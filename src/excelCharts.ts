import JSZip from "jszip";
export type Series = {
  name: string;
  range: string;
  values: (number | undefined)[];
};
export type Chart = {
  title: string;
  labels: string[];
  categories: string;
  data: Series[];
  line?: boolean;
};
const doc =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const ns = "http://schemas.openxmlformats.org/drawingml/2006/";
const colors = ["17879C", "D67430", "71982D", "8565B8", "C84C6E", "405AA0"];
const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rel = (items: string[]) =>
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  items
    .map(
      (s, i) =>
        '<Relationship Id="rId' +
        (i + 1) +
        '" Type="' +
        doc +
        "/" +
        (s.includes("charts/") ? "chart" : "drawing") +
        '" Target="' +
        s +
        '"/>',
    )
    .join("") +
  "</Relationships>";
function points(v: (string | number | undefined)[]) {
  return (
    '<c:ptCount val="' +
    v.length +
    '"/>' +
    v
      .map((x, i) =>
        x === undefined
          ? ""
          : '<c:pt idx="' + i + '"><c:v>' + xml(String(x)) + "</c:v></c:pt>",
      )
      .join("")
  );
}
function graph(c: Chart, index: number) {
  const kind = c.line ? "lineChart" : "barChart";
  const vals = c.data.flatMap((x) =>
    x.values.filter((v): v is number => v !== undefined),
  );
  const largest = Math.max(...vals.map(Math.abs)),
    small = Math.min(...vals),
    big = Math.max(...vals);
  const narrow = big > small && small > 0 && big - small < largest * 0.1;
  const scientific = largest > 0 && (largest < 0.001 || largest >= 1e5);
  const interval =
    (narrow ? big - small : Math.max(big, 0) - Math.min(small, 0)) / 3;
  const factor = 10 ** Math.floor(Math.log10(interval || 1));
  const unit = Math.ceil(interval / factor) * factor;
  const ticks =
    unit > 0 && !c.line && index !== 2
      ? '<c:majorUnit val="' + unit + '"/>'
      : "";
  const format = scientific ? "0.0E+00" : "General";
  const series = c.data
    .map((s, i) => {
      const fill =
        '<a:solidFill><a:srgbClr val="' +
        colors[c.line ? i : index] +
        '"/></a:solidFill>';
      return (
        '<c:ser><c:idx val="' +
        i +
        '"/><c:order val="' +
        i +
        '"/><c:tx><c:v>' +
        xml(s.name) +
        "</c:v></c:tx><c:spPr>" +
        (c.line ? '<a:ln w="26000">' + fill + "</a:ln>" : fill) +
        "</c:spPr>" +
        (c.line
          ? '<c:marker><c:symbol val="' +
            (s.values.length < 40 ? "circle" : "none") +
            '"/><c:size val="5"/></c:marker>'
          : "") +
        "<c:cat><c:strRef><c:f>" +
        xml(c.categories) +
        "</c:f><c:strCache>" +
        points(c.labels) +
        "</c:strCache></c:strRef></c:cat>" +
        "<c:val><c:numRef><c:f>" +
        xml(s.range) +
        "</c:f><c:numCache><c:formatCode>General</c:formatCode>" +
        points(s.values) +
        "</c:numCache></c:numRef></c:val>" +
        (c.line ? '<c:smooth val="0"/>' : "") +
        "</c:ser>"
      );
    })
    .join("");
  return (
    '<c:chartSpace xmlns:c="' +
    ns +
    'chart" xmlns:a="' +
    ns +
    'main" xmlns:r="' +
    doc +
    '"><c:lang val="ru-RU"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr sz="1300" b="1"/><a:t>' +
    xml(c.title) +
    '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:plotArea><c:layout/><c:' +
    kind +
    ">" +
    (c.line
      ? '<c:grouping val="standard"/>'
      : '<c:barDir val="bar"/><c:grouping val="clustered"/>') +
    series +
    '<c:axId val="1"/><c:axId val="2"/></c:' +
    kind +
    ">" +
    '<c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="' +
    (c.line ? "b" : "l") +
    '"/><c:tickLblPos val="low"/><c:crossAx val="2"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx>' +
    '<c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/>' +
    (c.line ? '<c:min val="0"/>' : "") +
    '</c:scaling><c:delete val="0"/><c:axPos val="' +
    (c.line ? "l" : "b") +
    '"/><c:majorGridlines><c:spPr><a:ln w="9000"><a:solidFill><a:srgbClr val="D4E1DD"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="' +
    format +
    '" sourceLinked="0"/><c:tickLblPos val="nextTo"/><c:crossAx val="1"/><c:crosses val="autoZero"/><c:crossBetween val="between"/>' +
    ticks +
    "</c:valAx></c:plotArea>" +
    (c.line
      ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>'
      : "") +
    '<c:plotVisOnly val="0"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>'
  );
}
// ExcelJS writes cells and styles. Add editable DrawingML charts after serialization.
export async function charts(buf: ArrayBuffer, items: Chart[], start: number) {
  const z = await JSZip.loadAsync(buf);
  const sheet = "xl/worksheets/sheet1.xml";
  const text = async (p: string) => z.file(p)!.async("string");
  z.file(
    sheet,
    (await text(sheet)).replace(
      "</worksheet>",
      '<drawing r:id="rId1"/></worksheet>',
    ),
  );
  z.file(
    "xl/worksheets/_rels/sheet1.xml.rels",
    rel(["../drawings/drawing1.xml"]),
  );
  const anchor = (tag: string, x: number, y: number) =>
    "<xdr:" +
    tag +
    "><xdr:col>" +
    x +
    "</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>" +
    y +
    "</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:" +
    tag +
    ">";
  const blocks = items
    .map((c, i) => {
      const k = i + 1,
        x = (i % 2) * 3,
        y = start + Math.floor(i / 2) * 15;
      z.file("xl/charts/chart" + k + ".xml", graph(c, i));
      return (
        "<xdr:twoCellAnchor>" +
        anchor("from", x, y) +
        anchor("to", i === items.length - 1 && x === 0 ? 6 : x + 3, y + 14) +
        '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' +
        (k + 1) +
        '" name="Диаграмма ' +
        k +
        '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' +
        ns +
        'chart"><c:chart xmlns:c="' +
        ns +
        'chart" xmlns:r="' +
        doc +
        '" r:id="rId' +
        k +
        '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>'
      );
    })
    .join("");
  z.file(
    "xl/drawings/drawing1.xml",
    '<xdr:wsDr xmlns:xdr="' +
      ns +
      'spreadsheetDrawing" xmlns:a="' +
      ns +
      'main">' +
      blocks +
      "</xdr:wsDr>",
  );
  z.file(
    "xl/drawings/_rels/drawing1.xml.rels",
    rel(items.map((_, i) => "../charts/chart" + (i + 1) + ".xml")),
  );
  const types = [
    "drawings/drawing1",
    ...items.map((_, i) => "charts/chart" + (i + 1)),
  ]
    .map(
      (p, i) =>
        '<Override PartName="/xl/' +
        p +
        '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing' +
        (i ? "ml.chart" : "") +
        '+xml"/>',
    )
    .join("");
  z.file(
    "[Content_Types].xml",
    (await text("[Content_Types].xml")).replace("</Types>", types + "</Types>"),
  );
  return z.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
}
