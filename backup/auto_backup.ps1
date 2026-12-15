$ErrorActionPreference = "Stop"
$MySQLDump = "C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysqldump.exe"
$BackupDir = "C:\backup_renthouse"
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFile = "$BackupDir\full_db_penyewaan_$Timestamp.sql"
$RetentionDays = 7

if (!(Test-Path -Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

Write-Host "=== MEMULAI FULL BACKUP (db_penyewaan) ===" -ForegroundColor Cyan
$StartTime = Get-Date

cmd /c "`"$MySQLDump`" -u root --single-transaction --routines --triggers --flush-logs --master-data=2 db_penyewaan > `"$BackupFile`""

$EndTime = Get-Date
$Duration = ($EndTime - $StartTime).TotalSeconds
$FileSizeMB = [math]::Round((Get-Item $BackupFile).Length / 1MB, 2)

Write-Host "[SUKSES] File Backup : $BackupFile" -ForegroundColor Green
Write-Host "[SUKSES] Ukuran File : $FileSizeMB MB" -ForegroundColor Green
Write-Host "[SUKSES] Durasi      : $([math]::Round($Duration, 2)) detik" -ForegroundColor Green

Write-Host "`n=== MENJALANKAN ROTASI BACKUP (> $RetentionDays HARI) ===" -ForegroundColor Cyan
$OldFiles = Get-ChildItem -Path $BackupDir -Filter "full_db_penyewaan_*.sql" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) }
if ($OldFiles.Count -eq 0) {
    Write-Host "Tidak ada file backup kadaluarsa yang perlu dihapus."
} else {
    $OldFiles | Remove-Item -Force
    Write-Host "Berhasil menghapus $($OldFiles.Count) file backup lama."
}
