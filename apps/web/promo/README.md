# The one-minute trailer

`main.tsx` draws any moment of the film from the game's own worlds, people and dice; `score.ts` makes its music and sounds with the game's own instruments. Neither is part of the game.

To make it again: `npm run dev -w @lj/web`, set `PROMO_WORK` (an empty folder with about 4 GB free) and `FFMPEG` (ffmpeg.exe), and in `apps/web`:

1. `node promo/cap.mjs "$PROMO_WORK/cap" wide` and `... tall`: films the real game at 60 frames a second
2. `node promo/shoot.mjs wide` and `... tall`: all frames, or only a part, for example `wide 34-38,54-57`
3. `node promo/sound.mjs`: `mix.wav`
4. `ffmpeg -framerate 60 -i film-wide/%04d.jpg -i mix.wav -af "volume=3.2dB,alimiter=limit=0.80:level=false" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -crf 17 -c:a aac -b:a 256k -t 60 -movflags +faststart trailer.mp4`
