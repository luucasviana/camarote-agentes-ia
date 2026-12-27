; o instalador guarda uma cópia dele mesmo, de 105 MB, para o atualizador do electron-builder, que o Camarote não usa. Ninguém a apagaria
!macro customInstall
  RMDir /r "$LOCALAPPDATA\${APP_FILENAME}-updater"
!macroend

; roda no desinstalador. Numa atualização não: a pessoa continua conectada
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ExecWait '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --desconectar'
  ${endIf}
!macroend
