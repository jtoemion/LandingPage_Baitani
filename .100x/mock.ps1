Set-Location "C:\Users\jtoem\Repo\LandingPage_Baitani-100x"
while ($true) {
  node scripts\mock-gas\server.mjs *>> .100x\mock-out.log
  Start-Sleep -Seconds 2
}
