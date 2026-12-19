@echo off
REM Roda uma coleta e grava o resultado em coleta.log (usado pelo Agendador de Tarefas).
cd /d "%~dp0.."
echo ===== %date% %time% ===== >> coleta.log
call npm run coletar >> coleta.log 2>&1
