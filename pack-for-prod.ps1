$excludePaths = @(
    "*\node_modules\*",
    "*\dist\*",
    "*\.git\*",
    "*\.docker\*",
    "*\logs\*",
    "*\.env.preview\*"
)

$source = "f:\VibleCoding\BehaviorAnalyticsServiceATSCADA"
$destination = "f:\VibleCoding\BehaviorAnalyticsServiceATSCADA\Production-Deploy.zip"

if (Test-Path $destination) {
    Remove-Item $destination -Force
}

# Use Compress-Archive with some wildcard exclusions if needed, or better, robocopy to a temp folder then zip.
$tempFolder = Join-Path $env:TEMP "DeployPack_$(Get-Random)"
New-Item -ItemType Directory -Path $tempFolder | Out-Null

Write-Host "Copying files to temporary directory..."
robocopy $source $tempFolder /E /XD node_modules dist .git logs /XF Production-Deploy.zip .DS_Store /NFL /NDL /NJH /NJS

Write-Host "Zipping the directory..."
Compress-Archive -Path "$tempFolder\*" -DestinationPath $destination -Force

Write-Host "Cleaning up temporary files..."
Remove-Item -Path $tempFolder -Recurse -Force

Write-Host "Done! Your package is ready at: $destination"
Write-Host "On your production server, simply extract this zip and run: docker-compose up -d --build"
