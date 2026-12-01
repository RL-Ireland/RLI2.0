!include LogicLib.nsh

!macro customInstall
  Push $OUTDIR
  SetOutPath "$PLUGINSDIR"
  File "${BUILD_RESOURCES_DIR}\install-scene.ps1"
  File "${BUILD_RESOURCES_DIR}\install-progress.ps1"
  File "${BUILD_RESOURCES_DIR}\prepare-scenes.py"
  ExecWait '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$PLUGINSDIR\install-scene.ps1" -SceneArchive "$INSTDIR\resources\scenes.zip" -PythonHome "$INSTDIR\resources\rli-python" -ProgressScript "$PLUGINSDIR\install-progress.ps1" -ScenePreprocessor "$PLUGINSDIR\prepare-scenes.py" -OverlayPages "$INSTDIR\Overlay Pages"' $0
  Pop $OUTDIR
  ${If} $0 != 0
    MessageBox MB_ICONSTOP "Scene setup did not complete. The RLI Overlay Controller installation will be cancelled."
    Abort
  ${EndIf}
  ExecShell "open" "$INSTDIR\Overlay Pages\README.txt"
!macroend
