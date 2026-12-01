param(
    [string]$SdkRoot = $env:ANDROID_HOME,
    [string]$JavaHome = $env:JAVA_HOME,
    [string]$BuildTools,
    [string]$Keystore,
    [string]$KeyAlias = 'dailyo',
    [string]$OutFile
)

$ErrorActionPreference = 'Stop'
if (!$SdkRoot) { $SdkRoot = $env:ANDROID_SDK_ROOT }
if (!$SdkRoot -or !$JavaHome) { throw 'Set ANDROID_HOME and JAVA_HOME or pass -SdkRoot and -JavaHome.' }
$SdkRoot = (Resolve-Path -LiteralPath $SdkRoot).Path
$JavaHome = (Resolve-Path -LiteralPath $JavaHome).Path
if (!$BuildTools) { $BuildTools = Join-Path $SdkRoot 'build-tools/35.0.0' }
$BuildTools = (Resolve-Path -LiteralPath $BuildTools).Path
$platform = Join-Path $SdkRoot 'platforms/android-35/android.jar'
if (!(Test-Path -LiteralPath $platform)) { $platform = Join-Path $SdkRoot 'android-35/android.jar' }
if (!(Test-Path -LiteralPath $platform)) { throw 'Install Android SDK Platform 35.' }
if ($Keystore) {
    $Keystore = (Resolve-Path -LiteralPath $Keystore).Path
    if (!$env:DAILYO_STORE_PASSWORD) { throw 'Set DAILYO_STORE_PASSWORD to sign the APK.' }
}
if (!$OutFile) {
    $name = if ($Keystore) { 'Dailyo.apk' } else { 'Dailyo-unsigned.apk' }
    $OutFile = Join-Path $PSScriptRoot "build/$name"
}
$OutFile = [IO.Path]::GetFullPath($OutFile)
$env:JAVA_HOME = $JavaHome

function Invoke-BuildTool {
    param([string]$Name, [string[]]$Arguments)
    & $Name @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Name exited with code $LASTEXITCODE" }
}

$stage = Join-Path $PSScriptRoot ('build/' + [Guid]::NewGuid().ToString('N'))
$classes = Join-Path $stage 'classes'
$dex = Join-Path $stage 'dex'
New-Item -ItemType Directory -Path $classes, $dex, (Split-Path -Parent $OutFile) -Force | Out-Null
$android = Join-Path $PSScriptRoot 'android'
$assets = Join-Path $PSScriptRoot 'dist'
$resources = Join-Path $stage 'resources.zip'
$base = Join-Path $stage 'base.apk'
$aligned = Join-Path $stage 'aligned.apk'
$javaFiles = @(Get-ChildItem -LiteralPath (Join-Path $android 'src') -Filter '*.java' | ForEach-Object FullName)
Invoke-BuildTool (Join-Path $BuildTools 'aapt2.exe') @('compile', '--dir', (Join-Path $android 'res'), '-o', $resources)
Invoke-BuildTool (Join-Path $BuildTools 'aapt2.exe') @('link', '-o', $base, '-I', $platform, '--manifest', (Join-Path $android 'AndroidManifest.xml'), $resources)
Invoke-BuildTool (Join-Path $JavaHome 'bin/javac.exe') (@('--release', '8', '-encoding', 'UTF-8', '-classpath', $platform, '-d', $classes) + $javaFiles)
$bytecode = @(Get-ChildItem -LiteralPath $classes -Filter '*.class' -Recurse | ForEach-Object FullName)
Invoke-BuildTool (Join-Path $BuildTools 'd8.bat') (@('--release', '--lib', $platform, '--min-api', '26', '--output', $dex) + $bytecode)
# The JDK archive tool keeps nested asset paths slash-separated on Windows.
Copy-Item -LiteralPath $assets -Destination (Join-Path $stage 'assets') -Recurse
Invoke-BuildTool (Join-Path $JavaHome 'bin/jar.exe') @('uf', $base, '-C', $stage, 'assets', '-C', $dex, 'classes.dex')
Invoke-BuildTool (Join-Path $BuildTools 'zipalign.exe') @('-P', '16', '-f', '4', $base, $aligned)
if ($Keystore) {
    Invoke-BuildTool (Join-Path $BuildTools 'apksigner.bat') @('sign', '--ks', $Keystore, '--ks-key-alias', $KeyAlias, '--ks-pass', 'env:DAILYO_STORE_PASSWORD', '--out', $OutFile, $aligned)
    Invoke-BuildTool (Join-Path $BuildTools 'apksigner.bat') @('verify', '--verbose', $OutFile)
} else {
    Copy-Item -LiteralPath $aligned -Destination $OutFile -Force
}
Write-Output $OutFile
