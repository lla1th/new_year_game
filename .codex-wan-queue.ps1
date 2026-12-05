$ErrorActionPreference='Stop'
$root='http://127.0.0.1:8188'
$w=Get-Content 'docs/intro-video/ksyusha-wan22.json' -Raw | ConvertFrom-Json
$v=@{}
foreach($n in $w.nodes){$v[[int]$n.id]=$n.widgets_values}
$modelRoot='C:/Users/marat/AppData/Local/Comfy-Desktop/ComfyUI-Shared/models'
$modelFiles=@{'diffusion_models'=$v[37][0];'text_encoders'=$v[38][0];'vae'=$v[39][0]}
foreach($folder in $modelFiles.Keys){
  $file=$modelFiles[$folder]
  $info=Invoke-RestMethod "https://huggingface.co/api/models/Comfy-Org/Wan-2.2/tree/main/split_files/$folder" | ForEach-Object { $_ } | Where-Object path -eq "split_files/$folder/$file"
  $local=Join-Path $modelRoot "$folder/$file"
  $hash=(Get-FileHash -LiteralPath $local -Algorithm SHA256).Hash
  if(!$info.lfs.oid -or $hash -ne $info.lfs.oid){throw "SHA256 mismatch: $file"}
  Write-Output "Verified $file"
}
$prompt=[ordered]@{
 '37'=@{class_type='UNETLoader'; inputs=@{unet_name=$v[37][0];weight_dtype=$v[37][1]}}
 '38'=@{class_type='CLIPLoader'; inputs=@{clip_name=$v[38][0];type=$v[38][1];device=$v[38][2]}}
 '39'=@{class_type='VAELoader'; inputs=@{vae_name=$v[39][0]}}
 '48'=@{class_type='ModelSamplingSD3'; inputs=@{model=@('37',0);shift=$v[48][0]}}
 '57'=@{class_type='LoadImage'; inputs=@{image=$v[57][0]}}
 '55'=@{class_type='Wan22ImageToVideoLatent'; inputs=@{vae=@('39',0);start_image=@('57',0);width=$v[55][0];height=$v[55][1];length=$v[55][2];batch_size=$v[55][3]}}
 '6'=@{class_type='CLIPTextEncode'; inputs=@{clip=@('38',0);text=$v[6][0]}}
 '7'=@{class_type='CLIPTextEncode'; inputs=@{clip=@('38',0);text=$v[7][0]}}
 '3'=@{class_type='KSampler'; inputs=@{model=@('48',0);positive=@('6',0);negative=@('7',0);latent_image=@('55',0);seed=$v[3][0];steps=$v[3][2];cfg=$v[3][3];sampler_name=$v[3][4];scheduler=$v[3][5];denoise=$v[3][6]}}
 '8'=@{class_type='VAEDecode'; inputs=@{samples=@('3',0);vae=@('39',0)}}
 '47'=@{class_type='SaveWEBM'; inputs=@{images=@('8',0);filename_prefix=$v[47][0];codec=$v[47][1];fps=$v[47][2];crf=$v[47][3]}}
}
$body=@{prompt=$prompt;extra_data=@{extra_pnginfo=@{workflow=$w}}} | ConvertTo-Json -Depth 100
$queue=Invoke-RestMethod "$root/prompt" -Method Post -ContentType 'application/json' -Body $body
$id=$queue.prompt_id
Write-Output "Queued $id"
do {
  Start-Sleep 8
  $result=(Invoke-RestMethod "$root/history/$id").$id
} until($result)
if(!$result.status.completed -or $result.status.status_str -ne 'success'){
  $result.status | ConvertTo-Json -Depth 30
  throw 'Generation failed'
}
$clip=$result.outputs.'47'.images | Select-Object -First 1
if(!$clip.filename){
  $result.outputs | ConvertTo-Json -Depth 20
  throw 'Video filename missing'
}
$source=Join-Path 'C:/Users/marat/AppData/Local/Comfy-Desktop/ComfyUI-Shared/output' "$($clip.subfolder)/$($clip.filename)"
ffmpeg -hide_banner -loglevel error -y -i $source -an -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart 'docs/intro-video/ksyusha-motion-test.mp4'
if($LASTEXITCODE -ne 0){throw 'MP4 conversion failed'}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -show_entries format=duration -of json 'docs/intro-video/ksyusha-motion-test.mp4'
if($LASTEXITCODE -ne 0){throw 'MP4 verification failed'}


