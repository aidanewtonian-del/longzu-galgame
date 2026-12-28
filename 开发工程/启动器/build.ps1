# Windows PowerShell 5.1 或 PowerShell 7。游戏资源直接在项目根目录下引用。
[CmdletBinding()]
param([ValidateSet('Release','Check','TestCast','TestStory')][string] $Mode='Release')
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$runtime=Join-Path $root 'runtime'
$project=Join-Path $root 'game'
$dev=Join-Path $root '开发工程'
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
foreach($f in @($csc,"$runtime\WebView2Loader.dll","$project\index.html","$project\favicon.ico","$PSScriptRoot\Tide.cs","$PSScriptRoot\tide.manifest")){
 if(!(Test-Path -LiteralPath $f -PathType Leaf)){throw "缺少必需的文件 $f"}
}
$test=$Mode -ne 'Release'
$work=Join-Path $dev 'work'
New-Item -ItemType Directory -Path $work -Force | Out-Null
$out=Join-Path $work ("build-"+$Mode+"-"+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -ItemType Directory -Path $out | Out-Null
$source="$PSScriptRoot\Tide.cs"
$exeName='龙族galgame.exe'
$exe=Join-Path $out $exeName
$flags=@('/nologo','/codepage:65001','/target:winexe','/platform:x64','/optimize+',"/win32icon:$project\favicon.ico","/win32manifest:$PSScriptRoot\tide.manifest",'/r:System.dll','/r:System.Core.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',"/r:$runtime\Microsoft.Web.WebView2.Core.dll","/r:$runtime\Microsoft.Web.WebView2.WinForms.dll","/out:$exe")
if($test) {
 Copy-Item -LiteralPath $project -Destination "$out\game" -Recurse
 Copy-Item -LiteralPath $runtime -Destination "$out\runtime" -Recurse
 Copy-Item -LiteralPath "$PSScriptRoot\Observe.js" -Destination $out
 Copy-Item -LiteralPath "$PSScriptRoot\$Mode.js" -Destination "$out\Check.js"
 if($Mode -eq 'TestCast'){Copy-Item -LiteralPath "$dev\验证\frame-test.mp4" -Destination "$out\game"}
 $src=[IO.File]::ReadAllText($source)
 $start=$src.IndexOf('            web.NavigationCompleted+=')
 $end=$src.IndexOf('#endif',$start)
 if($start -lt 0 -or $end -lt 0){throw '找不到测试注入点'}
 $src=$src.Substring(0,$start)+[IO.File]::ReadAllText("$PSScriptRoot\Check.csinc")+[Environment]::NewLine+$src.Substring($end)
 $source="$out\PROBE.cs"
 [IO.File]::WriteAllText($source,$src,[Text.UTF8Encoding]::new($true))
 $flags+='/d:PROBE','/r:System.Web.Extensions.dll'
}
& $csc @flags $source
if($LASTEXITCODE -ne 0){throw '编译失败'}
if(!$test){
 $target=Join-Path $root $exeName
 Copy-Item -LiteralPath $exe -Destination $target -Force
 if((Get-FileHash -LiteralPath $exe).Hash -ne (Get-FileHash -LiteralPath $target).Hash){throw '发布校验失败'}
 Write-Output "发布成功 $target"
 return
}
$count=if($Mode -in @('TestCast','TestStory')){2}else{1}
for($i=0;$i -lt $count;$i++){
 $proc=Start-Process -FilePath $exe -WorkingDirectory $out -WindowStyle Hidden -PassThru
 if(!$proc.WaitForExit(80000)){throw '启动器测试超时'}
 foreach($file in @('check.log','error.log')){
  if(Test-Path -LiteralPath "$out\$file"){Get-Content -LiteralPath "$out\$file" -Encoding UTF8}
 }
 if($proc.ExitCode -ne 0){throw "WebView2 测试失败 $($proc.ExitCode)"}
 if(!(Test-Path -LiteralPath "$out\check.log") -or !(Test-Path -LiteralPath "$out\probe.png") -or !(Test-Path -LiteralPath "$out\玩家数据\WebView2")){throw '测试文件或存档路径异常'}
}
Write-Output "测试通过 $out"
