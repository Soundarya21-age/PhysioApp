$file = 'C:\Users\rajes\Physio\frontend\src\App.js'
$content = Get-Content $file -Raw
$newContent = $content -replace "import './App.css';", "import './App.css';" + [environment]::NewLine + "import './App-enhanced-styles.css';"
$newContent | Set-Content $file
Write-Host 'Added enhanced styles import to App.js'
