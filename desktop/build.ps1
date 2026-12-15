$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:PSModulePath = "$PSHOME\Modules;" + $env:PSModulePath
Import-Module Microsoft.PowerShell.Utility,Microsoft.PowerShell.Archive
$nsis = $env:NSIS_EXE
if (!$nsis) {
    $nsis = Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'NSIS\makensis.exe'
    if (!(Test-Path $nsis)) { $nsis = (Get-Command makensis.exe).Source }
}
New-Item -ItemType Directory -Force ../.build,../release | Out-Null
$zip = '../.build/web.zip'
if (!(Test-Path $zip)) {
    Invoke-WebRequest -UseBasicParsing -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile $zip
}
if ((Get-FileHash $zip).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74') {
    throw 'WebView2 SDK checksum mismatch'
}
Expand-Archive $zip ../.build/web -Force
$stage = '../.build/' + [guid]::NewGuid().ToString()
New-Item -ItemType Directory $stage | Out-Null
Copy-Item ../.build/web/lib/net462/Microsoft.Web.WebView2.Core.dll,../.build/web/lib/net462/Microsoft.Web.WebView2.WinForms.dll,../.build/web/runtimes/win-x64/native/WebView2Loader.dll,../.build/web/LICENSE.txt,../.build/web/NOTICE.txt $stage
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /win32icon:app.ico "/out:$stage/VychMat.exe" "/r:$stage/Microsoft.Web.WebView2.Core.dll" "/r:$stage/Microsoft.Web.WebView2.WinForms.dll" Window.cs
if ($LASTEXITCODE) { throw 'C# compilation failed' }
Copy-Item ../dist "$stage/app" -Recurse
$root = (Resolve-Path $stage).Path
Get-ChildItem $root -Recurse -File | ForEach-Object {
    'Delete "$INSTDIR' + $_.FullName.Substring($root.Length) + '"'
} | Set-Content ../.build/files.nsh -Encoding utf8
& $nsis /V2 /INPUTCHARSET UTF8 "/DPAYLOAD=$root" setup.nsi
if ($LASTEXITCODE) { throw 'NSIS failed' }
if ((Split-Path $root) -eq (Resolve-Path ../.build).Path) { Remove-Item -LiteralPath $root -Force -Recurse }
Write-Host 'Installer created in release\setup.exe'
