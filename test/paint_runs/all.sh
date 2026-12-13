PORT=5291 MP=28691 node test/paint_drive.mjs test/paint_runs/party.mjs > out/paint/party.log 2>&1
PORT=5291 node test/paint_drive.mjs test/paint_runs/solo.mjs > out/paint/desk.log 2>&1
GAME=1 SHOTS=1 PORT=5291 node test/paint_drive.mjs test/paint_views.mjs > out/paint/views.log 2>&1
