# Teledysk „Czarny kogut” (Remotion)

Teledysk do piosenki z ekranu tytułowego gry, złożony z grafik gry (`../assets`, podlinkowanych jako `public/assets`).
Tekst karaoke i czasy słów są wspólne z grą: `../js/lyrics.js`. Postacie podskakują w rytm utworu (94,15 BPM).

```bash
cd video
npm install
npm run studio        # podgląd w przeglądarce, z osią czasu
npm run render        # out/black_cock_teledysk.mp4 (1920x1080, 30 kl./s)
```

W chmurowym środowisku Claude Code render używa preinstalowanego Chromium:
`npx remotion render src/index.ts Teledysk out/black_cock_teledysk.mp4 --browser-executable=/opt/pw-browsers/chromium`

Sceny (czasy w sekundach) są w tablicy `SCENES` na końcu `src/Teledysk.tsx`.
Remotion jest darmowy dla osób prywatnych i małych firm (do 3 osób); większe firmy potrzebują licencji.
