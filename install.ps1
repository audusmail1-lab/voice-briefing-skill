param(
  [switch]$SkillOnly,
  [string]$Workspace = ""
)

$ErrorActionPreference = "Stop"
$ZipUrl = "https://github.com/audusmail1-lab/voice-briefing-skill/archive/refs/heads/main.zip"
$TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("voice-briefing-" + [Guid]::NewGuid().ToString("N"))
$ZipPath = Join-Path $TmpDir "voice-briefing.zip"

New-Item -ItemType Directory -Force -Path $TmpDir | Out-Null
try {
  Write-Host "Downloading Voice Briefing..."
  Invoke-WebRequest -Uri $ZipUrl -OutFile $ZipPath
  Expand-Archive -Path $ZipPath -DestinationPath $TmpDir -Force
  $SrcDir = Get-ChildItem -Path $TmpDir -Directory -Filter "voice-briefing-skill-*" | Select-Object -First 1
  if (-not $SrcDir) { throw "Downloaded archive did not contain voice-briefing-skill folder." }

  if ($Workspace -ne "") {
    $Dest = Join-Path $Workspace ".agents\skills\voice-briefing"
    if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
    New-Item -ItemType Directory -Force -Path $Dest | Out-Null
    Copy-Item -Recurse -Force (Join-Path $SrcDir.FullName "skills\voice-briefing\*") $Dest
    Write-Host "Installed Voice Briefing workspace skill to: $Dest"
  } elseif ($SkillOnly) {
    $Dest = Join-Path $env:USERPROFILE ".gemini\config\skills\voice-briefing"
    if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
    New-Item -ItemType Directory -Force -Path $Dest | Out-Null
    Copy-Item -Recurse -Force (Join-Path $SrcDir.FullName "skills\voice-briefing\*") $Dest
    Write-Host "Installed Voice Briefing skill to: $Dest"
  } else {
    $Dest = Join-Path $env:USERPROFILE ".gemini\config\plugins\voice-briefing"
    if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
    New-Item -ItemType Directory -Force -Path $Dest | Out-Null
    foreach ($item in @("plugin.json", "README.md", "LICENSE", "assets", "skills")) {
      Copy-Item -Recurse -Force (Join-Path $SrcDir.FullName $item) $Dest
    }
    Write-Host "Installed Voice Briefing plugin to: $Dest"
  }

  if ($env:GEMINI_API_KEY) {
    Write-Host "Studio neural voice ready (GEMINI_API_KEY detected)."
  } else {
    Write-Host "Works immediately with browser speech! For studio neural voices, set GEMINI_API_KEY or add it to $env:USERPROFILE\.gemini\.env."
  }
} finally {
  if (Test-Path $TmpDir) { Remove-Item -Recurse -Force $TmpDir }
}
