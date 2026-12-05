$ErrorActionPreference='Stop'
$root='C:/Users/marat/AppData/Local/Comfy-Desktop/ComfyUI-Shared/models'
$models=@(
 @{Folder='vae'; Name='wan2.2_vae.safetensors'; Size=1409400960},
 @{Folder='text_encoders'; Name='umt5_xxl_fp8_e4m3fn_scaled.safetensors'; Size=6735906897},
 @{Folder='diffusion_models'; Name='wan2.2_ti2v_5B_fp16.safetensors'; Size=9999658848}
)
$chunk=32MB
$jobs=foreach($m in $models){
  $m.Path=Join-Path $root "$($m.Folder)/$($m.Name)"
  if((Test-Path -LiteralPath $m.Path) -and (Get-Item -LiteralPath $m.Path).Length -eq $m.Size){continue}
  if(Test-Path -LiteralPath $m.Path){throw "Unexpected file: $($m.Path)"}
  $m.Stage=New-Item -ItemType Directory -Force -Path "$($m.Path).chunks"
  $m.Parts=@(for($start=0L;$start -lt $m.Size;$start+=$chunk){
    $end=[Math]::Min($m.Size-1,$start+$chunk-1)
    @{Start=$start; End=$end; Path=(Join-Path $m.Stage.FullName "$start.chunk"); Url="https://huggingface.co/Comfy-Org/Wan-2.2/resolve/main/split_files/$($m.Folder)/$($m.Name)"}
  })
  $m.Parts
}
$jobs | ForEach-Object -ThrottleLimit 12 -Parallel {
  $part=$_
  $size=$part.End-$part.Start+1
  if((Test-Path -LiteralPath $part.Path) -and (Get-Item -LiteralPath $part.Path).Length -eq $size){return}
  $status=curl.exe -fsSL --retry 4 --retry-all-errors --connect-timeout 20 --max-time 300 --range "$($part.Start)-$($part.End)" --output $part.Path --write-out '%{http_code}' $part.Url
  if($LASTEXITCODE -ne 0 -or $status -ne '206' -or (Get-Item -LiteralPath $part.Path).Length -ne $size){
    throw "Invalid range $($part.Start)-$($part.End): $status"
  }
}
foreach($m in $models){
  if(!$m.Parts){continue}
  $assembled="$($m.Path).assembling"
  $stream=[IO.File]::Create($assembled)
  try {
    foreach($part in $m.Parts){
      if((Get-Item -LiteralPath $part.Path).Length -ne ($part.End-$part.Start+1)){throw "Invalid chunk: $($part.Path)"}
      $inputStream=[IO.File]::OpenRead($part.Path)
      try {$inputStream.CopyTo($stream)} finally {$inputStream.Dispose()}
    }
  } finally {$stream.Dispose()}
  if((Get-Item -LiteralPath $assembled).Length -ne $m.Size){throw "Wrong size: $assembled"}
  if(Test-Path -LiteralPath $m.Path){
    if((Get-Item -LiteralPath $m.Path).Length -ne $m.Size){throw "Unexpected file: $($m.Path)"}
    Remove-Item -LiteralPath $assembled
  } else {Move-Item -LiteralPath $assembled -Destination $m.Path}
  foreach($part in $m.Parts){Remove-Item -LiteralPath $part.Path}
  Remove-Item -LiteralPath $m.Stage.FullName
  Write-Output "Installed $($m.Name)"
}

