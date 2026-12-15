import katex from 'katex';
import 'katex/dist/katex.min.css';

export function Formula({children,tex, block=false}:{children?:string;tex?:string;block?:boolean}) {
  return <span className={block?'formula formula-block':'formula'} dangerouslySetInnerHTML={{__html:katex.renderToString(tex??children??'',{throwOnError:false,displayMode:block,strict:'ignore',trust:false})}} />;
}
