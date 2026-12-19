# Cria (ou atualiza) uma tarefa no Agendador de Tarefas do Windows que roda a coleta
# a cada 15 minutos enquanto você estiver logado. Cada busca só é verificada quando passa o
# intervalo dela (campo "verificar a cada" na tela, padrão 60 min).
#
# Uso (PowerShell, na pasta do projeto):
#   powershell -ExecutionPolicy Bypass -File scripts\agendar-windows.ps1            # a cada 15 min
#   powershell -ExecutionPolicy Bypass -File scripts\agendar-windows.ps1 -Minutos 30
#   powershell -ExecutionPolicy Bypass -File scripts\agendar-windows.ps1 -Remover

param(
  [int]$Minutos = 15,
  [switch]$Remover
)

$nome = 'LocalizadorDeCarros'

if ($Remover) {
  Unregister-ScheduledTask -TaskName $nome -Confirm:$false -ErrorAction SilentlyContinue
  Write-Host "Tarefa '$nome' removida."
  exit 0
}

$script = Join-Path $PSScriptRoot 'coletar.cmd'
$acao = New-ScheduledTaskAction -Execute 'cmd.exe' -Argument "/c `"$script`""
$gatilho = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes $Minutos)
$ajustes = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries `
  -AllowStartIfOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -MultipleInstances IgnoreNew

Register-ScheduledTask -TaskName $nome -Action $acao -Trigger $gatilho -Settings $ajustes `
  -Description 'Busca anúncios de carros e envia alertas por e-mail' -Force | Out-Null

Write-Host "Pronto: a tarefa roda a cada $Minutos minutos e coleta as buscas que estiverem na hora. O log fica em coleta.log."
