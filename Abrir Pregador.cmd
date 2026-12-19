@echo off
rem Liga o Pregador neste computador e abre no navegador. Fechar esta janela desliga o app.
title Pregador - deixe esta janela aberta
cd /d "%~dp0"
set "PORT=3400"
set "API_PORT=3400"

curl.exe -s -f -m 3 -o nul http://localhost:3400/api/site
if not errorlevel 1 (
  echo O Pregador ja esta ligado. Abrindo no navegador...
  start "" http://localhost:3400
  timeout /t 3 >nul 2>&1
  exit /b 0
)

if not exist "api\dist\index.js" goto montar
if not exist "web\dist\index.html" goto montar
goto ligar

:montar
echo Preparando o app pela primeira vez. Isso leva alguns minutos...
call npm run build
if errorlevel 1 goto erro

:ligar
echo.
echo  Ligando o Pregador. O navegador abre sozinho em instantes.
echo  Deixe esta janela aberta enquanto usar. Para desligar, feche a janela.
echo.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 60;$i++){try{$null=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:3400/api/site;Start-Process http://localhost:3400;break}catch{Start-Sleep 1}}"
call npm start

:erro
echo.
echo O Pregador parou. Se voce nao fechou de proposito, tire uma foto desta janela.
pause
