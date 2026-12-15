Unicode true
!include "MUI2.nsh"
Name "Вычислительная математика"
OutFile "..\release\setup.exe"
InstallDir "$LOCALAPPDATA\Programs\VychMat"
RequestExecutionLevel user
Icon "app.ico"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\VychMat.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
Section
SetOutPath "$INSTDIR"
SetOverwrite ifdiff
File /r "${PAYLOAD}\*"
SetOverwrite on
Delete "$INSTDIR\app\assets\index-CbRoTMrg.js"
Delete "$INSTDIR\app\assets\index-CDRBF28i.css"
WriteUninstaller "$INSTDIR\Uninstall.exe"
CreateShortCut "$DESKTOP\ВычМат 2.lnk" "$INSTDIR\VychMat.exe"
CreateShortCut "$SMPROGRAMS\ВычМат 2.lnk" "$INSTDIR\VychMat.exe"
WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VychMat2" "DisplayName" "Вычислительная математика 2.9"
WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VychMat2" "DisplayIcon" "$INSTDIR\VychMat.exe"
WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VychMat2" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
!include "..\.build\files.nsh"
Delete "$INSTDIR\app\assets\books-DariAOko.js"
Delete "$INSTDIR\app\assets\index-BBugTNst.js"
Delete "$INSTDIR\app\assets\index-CaiMdufK.css"
Delete "$INSTDIR\app\assets\index-CbdRs_iO.js"
Delete "$INSTDIR\app\assets\index-DVKr0Qfk.css"
Delete "$INSTDIR\app\assets\books-DmXRBlG7.js"
Delete "$INSTDIR\app\assets\react-PY5S7aRQ.js"
Delete "$DESKTOP\ВычМат 2.lnk"
Delete "$SMPROGRAMS\ВычМат 2.lnk"
DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VychMat2"
Delete "$INSTDIR\Uninstall.exe"
RMDir "$INSTDIR\app\assets"
RMDir "$INSTDIR\app\examples"
RMDir "$INSTDIR\app"
RMDir "$INSTDIR"
SectionEnd
