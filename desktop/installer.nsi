; Windows installer: per user, no administrator rights. Build: makensis -DSRC=<app folder> -DOUT=<file.exe> -DICO=<icon.ico> -DVER=1.0.0 installer.nsi
Unicode true
!include "MUI2.nsh"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Sopan"
Name "Sopan"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Sopan"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_WELCOMEPAGE_TEXT "Free study app for the Haryana Civil Services exam. It is not an official app.$\r$\n$\r$\nClose Sopan first if it is open, then click Install."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Sopan.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "Sopan"
VIAddVersionKey "FileDescription" "Sopan installer"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "Prince Evans"
Section
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall Sopan.exe"
  CreateShortcut "$SMPROGRAMS\Sopan.lnk" "$INSTDIR\Sopan.exe"
  CreateShortcut "$DESKTOP\Sopan.lnk" "$INSTDIR\Sopan.exe"
  WriteRegStr HKCU "Software\Classes\sopan" "" "URL:Sopan sign-in"
  WriteRegStr HKCU "Software\Classes\sopan" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\sopan\shell\open\command" "" '"$INSTDIR\Sopan.exe" "%1"'
  WriteRegStr HKCU "${KEY}" "DisplayName" "Sopan"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${KEY}" "Publisher" "Prince Evans"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Sopan.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall Sopan.exe"'
SectionEnd
Section "Uninstall"
  ; Removes the app only. Study progress stays in AppData\Roaming, so installing again brings it back.
  Delete "$SMPROGRAMS\Sopan.lnk"
  Delete "$DESKTOP\Sopan.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Classes\sopan"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
