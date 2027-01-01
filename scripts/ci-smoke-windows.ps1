# Installs, launches, single-instance checks, and uninstalls the Windows release artifacts.
# Runs on the GitHub-hosted Windows runner after the Tauri bundle step.
param(
  [Parameter(Mandatory = $true)]
  [string]$Version
)

$ErrorActionPreference = 'Stop'
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$assetsDir = Join-Path $repoRoot 'release-assets'
$nsis = Join-Path $assetsDir "2027-Planner-$Version-windows-x64-setup.exe"
$msi = Join-Path $assetsDir "2027-Planner-$Version-windows-x64.msi"

function Assert-File([string]$Path, [string]$Label) {
  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
    throw "Missing ${Label}: $Path"
  }
}

function Get-UninstallEntries {
  $keys = @(
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
  )
  return @(Get-ItemProperty -Path $keys -ErrorAction SilentlyContinue | Where-Object {
    $_.DisplayName -and ($_.DisplayName -like '2027 Planner*')
  })
}

function Find-InstalledApp {
  $candidates = New-Object System.Collections.Generic.List[string]

  foreach ($entry in (Get-UninstallEntries)) {
    if ($entry.DisplayIcon) {
      $icon = ([string]$entry.DisplayIcon).Trim('"') -replace ',\s*-?\d+$', ''
      if ($icon -match '\.exe$') { $candidates.Add($icon) }
    }
    if ($entry.InstallLocation) {
      $location = ([string]$entry.InstallLocation).Trim('"')
      if (Test-Path -LiteralPath $location -PathType Container) {
        Get-ChildItem -LiteralPath $location -Filter '*.exe' -File -ErrorAction SilentlyContinue |
          Where-Object { $_.Name -notmatch 'uninstall' } |
          ForEach-Object { $candidates.Add($_.FullName) }
      }
    }
  }

  $roots = @(
    (Join-Path $env:LOCALAPPDATA '2027 Planner'),
    (Join-Path $env:LOCALAPPDATA 'Programs\2027 Planner'),
    (Join-Path $env:ProgramFiles '2027 Planner')
  )
  if (${env:ProgramFiles(x86)}) {
    $roots += (Join-Path ${env:ProgramFiles(x86)} '2027 Planner')
  }
  foreach ($root in $roots) {
    if (Test-Path -LiteralPath $root -PathType Container) {
      Get-ChildItem -LiteralPath $root -Filter '*.exe' -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notmatch 'uninstall' } |
        ForEach-Object { $candidates.Add($_.FullName) }
    }
  }

  foreach ($candidate in ($candidates | Select-Object -Unique)) {
    if (Test-Path -LiteralPath $candidate -PathType Leaf) {
      return (Get-Item -LiteralPath $candidate)
    }
  }
  return $null
}

function Wait-InstalledApp([int]$Seconds = 30) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    $app = Find-InstalledApp
    if ($app) { return $app }
    Start-Sleep -Milliseconds 500
  } while ((Get-Date) -lt $deadline)
  throw '2027 Planner was not found after installation.'
}

function Wait-NotInstalled([int]$Seconds = 30) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (-not (Find-InstalledApp)) { return }
    Start-Sleep -Milliseconds 500
  } while ((Get-Date) -lt $deadline)
  throw '2027 Planner is still present after uninstall.'
}

function Stop-AppProcesses([string]$ExePath) {
  $processName = [IO.Path]::GetFileNameWithoutExtension($ExePath)
  Get-Process -Name $processName -ErrorAction SilentlyContinue |
    Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 1
}

function Test-AppLaunch([System.IO.FileInfo]$App) {
  $exe = $App.FullName
  $info = $App.VersionInfo
  if ($info.ProductVersion -and ($info.ProductVersion -notlike "$Version*")) {
    Write-Warning "Version resource reports ProductVersion=$($info.ProductVersion), expected $Version*"
  }
  Write-Host "Launching $exe (version resource: $($info.ProductVersion))"
  $first = Start-Process -FilePath $exe -PassThru
  Start-Sleep -Seconds 8
  $first.Refresh()
  if ($first.HasExited) {
    throw "App exited during startup (exit code $($first.ExitCode))."
  }

  Write-Host "First instance is running (pid $($first.Id)); launching a second instance..."
  $second = Start-Process -FilePath $exe -PassThru
  $deadline = (Get-Date).AddSeconds(15)
  while (-not $second.HasExited -and (Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 250
    $second.Refresh()
  }
  if (-not $second.HasExited) {
    Stop-Process -Id $second.Id -Force -ErrorAction SilentlyContinue
    throw 'A second app instance stayed open instead of handing off to the first.'
  }
  $first.Refresh()
  if ($first.HasExited) {
    throw 'The first app instance exited when a second instance was launched.'
  }

  Stop-Process -Id $first.Id -Force -ErrorAction SilentlyContinue
  Stop-AppProcesses $exe
}

function Install-Nsis {
  Write-Host "== NSIS install =="
  $proc = Start-Process -FilePath $nsis -ArgumentList '/S' -Wait -PassThru
  if ($proc.ExitCode -ne 0) { throw "NSIS installer failed with exit code $($proc.ExitCode)." }
  $app = Wait-InstalledApp
  Write-Host "Installed to $($app.Directory.FullName)"
  Test-AppLaunch $app

  Write-Host "== NSIS uninstall =="
  Stop-AppProcesses $app.FullName
  $uninstallers = @(Get-ChildItem -LiteralPath $app.Directory.FullName -Filter 'uninstall*.exe' -File -ErrorAction SilentlyContinue)
  if ($uninstallers.Count -eq 0) {
    $entry = Get-UninstallEntries | Select-Object -First 1
    if ($entry -and $entry.UninstallString) {
      $uninstallerPath = (([string]$entry.UninstallString).Trim('"') -replace ',\s*-?\d+$', '')
      if (Test-Path -LiteralPath $uninstallerPath -PathType Leaf) {
        $uninstallers = @(Get-Item -LiteralPath $uninstallerPath)
      }
    }
  }
  if ($uninstallers.Count -eq 0) { throw 'Could not find the NSIS uninstaller.' }
  foreach ($uninstaller in $uninstallers) {
    $proc = Start-Process -FilePath $uninstaller.FullName -ArgumentList '/S' -Wait -PassThru
    if ($proc.ExitCode -ne 0) { throw "NSIS uninstaller failed with exit code $($proc.ExitCode)." }
  }
  Wait-NotInstalled
}

function Install-Msi {
  Write-Host "== MSI install =="
  $proc = Start-Process -FilePath 'msiexec.exe' `
    -ArgumentList @('/i', "`"$msi`"", '/qn', '/norestart') -Wait -PassThru
  if ($proc.ExitCode -ne 0 -and $proc.ExitCode -ne 3010) {
    throw "MSI installer failed with exit code $($proc.ExitCode)."
  }
  $app = Wait-InstalledApp
  Write-Host "Installed to $($app.Directory.FullName)"
  Test-AppLaunch $app

  Write-Host "== MSI uninstall =="
  Stop-AppProcesses $app.FullName
  $proc = Start-Process -FilePath 'msiexec.exe' `
    -ArgumentList @('/x', "`"$msi`"", '/qn', '/norestart') -Wait -PassThru
  if ($proc.ExitCode -ne 0 -and $proc.ExitCode -ne 3010) {
    throw "MSI uninstaller failed with exit code $($proc.ExitCode)."
  }
  Wait-NotInstalled
}

Assert-File $nsis 'NSIS installer'
Assert-File $msi 'MSI installer'
Install-Nsis
Start-Sleep -Seconds 2
Install-Msi

$leftovers = @(Get-UninstallEntries)
foreach ($entry in $leftovers) {
  Write-Warning "Leftover uninstall entry: $($entry.DisplayName) ($($entry.PSChildName))"
}
Write-Host 'Windows installer smoke test PASS'
