param([string[]]$Only = @())
$ErrorActionPreference = 'Stop'
$targetFolder = 'D:\AI\earlybird-travel-crm\docs\user-guides'
$reviewFolder = 'D:\AI\earlybird-travel-crm\output\user-guide-review\rendered'
New-Item -ItemType Directory -Path $reviewFolder -Force | Out-Null
$wordApp = New-Object -ComObject Word.Application
$wordApp.Visible = $false
$wordApp.DisplayAlerts = 0
$renderResults = @()
try {
  foreach ($guideFile in (Get-ChildItem -LiteralPath $targetFolder -Filter '*.docx')) {
    if ($Only.Count -gt 0 -and $Only -notcontains $guideFile.BaseName) { continue }
    $wordDoc = $null
    try {
      $wordDoc = $wordApp.Documents.Open($guideFile.FullName, $false, $true)
      $wordDoc.Repaginate()
      $pageCount = $wordDoc.ComputeStatistics(2)
      $pdfPath = Join-Path $reviewFolder ($guideFile.BaseName + '.pdf')
      $wordDoc.ExportAsFixedFormat($pdfPath, 17)
      $renderResults += [PSCustomObject]@{name=$guideFile.Name;pages=$pageCount;pdf=$pdfPath}
      Write-Output ($guideFile.Name + ' rendered ' + $pageCount + ' pages')
    } finally {
      if ($wordDoc) { $wordDoc.Close(0); [System.Runtime.InteropServices.Marshal]::ReleaseComObject($wordDoc) | Out-Null }
    }
  }
} finally {
  $wordApp.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($wordApp) | Out-Null
}
$renderResults | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $reviewFolder 'page-counts.json') -Encoding utf8
