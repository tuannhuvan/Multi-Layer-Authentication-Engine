[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][ValidatePattern('^.*AuthShield.*$')][string]$ObservedWindowTitle,
 [Parameter(Mandatory=$true)][switch]$PrivacyChecked,
 [ValidateRange(5,600)][int]$Seconds=180,
 [string]$Ffmpeg='D:\AuthShield-Staging-Tools\ffmpeg\ffmpeg-9.1-essentials_build\bin\ffmpeg.exe',
 [Parameter(Mandatory=$true)][string]$OutputFile
)
$ErrorActionPreference='Stop'
if(-not $PrivacyChecked){throw 'Observe an unlocked desktop and the dedicated admin window first. Verify ?recording=1 hides TOTP; never record credential entry.'}
if(-not (Test-Path -LiteralPath $Ffmpeg -PathType Leaf)){throw 'The checksum-verified private FFmpeg binary is missing.'}
$repositoryRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$videoRoot=Join-Path $repositoryRoot 'reports\admin-video'
$target=[IO.Path]::GetFullPath($OutputFile)
if(-not $target.StartsWith($videoRoot+'\',[StringComparison]::OrdinalIgnoreCase)-or[IO.Path]::GetExtension($target)-ne'.mp4'){throw 'Use a new MP4 inside this checkout reports/admin-video directory.'}
if(Test-Path -LiteralPath $target){throw 'Preserve the existing video. Choose another output filename.'}
New-Item -ItemType Directory -Force -Path $videoRoot|Out-Null
# Use an exact title observed through Computer Use for one dedicated staging window.
# Never substitute desktop capture or a guessed window if gdigrab cannot bind it.
# Only video is captured: no microphone, system audio, or system volume changes.
& $Ffmpeg '-hide_banner' '-loglevel' 'warning' '-n' '-f' 'gdigrab' '-framerate' '15' '-draw_mouse' '0' '-i' ('title='+$ObservedWindowTitle) '-t' $Seconds '-an' '-vf' 'pad=ceil(iw/2)*2:ceil(ih/2)*2' '-c:v' 'libx264' '-threads' '2' '-preset' 'veryfast' '-crf' '21' '-pix_fmt' 'yuv420p' '-movflags' '+faststart' $target
if($LASTEXITCODE-ne0){throw 'Window recording failed. No successful-video evidence was produced.'}
Write-Output ('Recorded the explicitly selected window only: '+$target)
