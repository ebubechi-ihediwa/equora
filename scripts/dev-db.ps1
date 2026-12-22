# Starts/stops/initialises the project-local PostgreSQL 17 dev instance (port 54329).
# Usage: pwsh scripts/dev-db.ps1 [start|stop|init|status]
param([ValidateSet('start','stop','init','status')][string]$Action = 'start')
$root = Split-Path $PSScriptRoot -Parent
$bin = "C:\Program Files\PostgreSQL\17\bin"  # pinned: the data dir is PG17 format
$data = Join-Path $root '.devdb\data'
$port = 54329
switch ($Action) {
  'init' {
    New-Item -ItemType Directory -Force (Join-Path $root '.devdb') | Out-Null
    Set-Content -NoNewline -Path (Join-Path $root '.devdb\pw.txt') -Value 'equora_dev_pw'
    & "$bin\initdb.exe" -D $data -U equora --pwfile=(Join-Path $root '.devdb\pw.txt') --auth=scram-sha-256 -E UTF8
    & "$bin\pg_ctl.exe" -D $data -o "-p $port" -l (Join-Path $root '.devdb\pg.log') start
    $env:PGPASSWORD = 'equora_dev_pw'
    foreach ($db in 'equora','equora_test') { & "$bin\psql.exe" -h 127.0.0.1 -p $port -U equora -d postgres -c "create database $db" }
  }
  'start'  { & "$bin\pg_ctl.exe" -D $data -o "-p $port" -l (Join-Path $root '.devdb\pg.log') start }
  'stop'   { & "$bin\pg_ctl.exe" -D $data stop }
  'status' { & "$bin\pg_ctl.exe" -D $data status }
}
