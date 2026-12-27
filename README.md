# th06-wasm

This is a unofficial WebAssembly port of *Touhou Koumakyou ~ the Embodiment of Scarlet Devil* (TH06)
This version has saves, fullscreen, and just playable i guess.

## For legal issues, please go [here](https://th06-wasm.pages.dev/legal)

## Local setup & build

```
npm install
npm run build
npm run preview
```

## Game files & local hashing

Files are verified & mounted locally in the browser via a Web Worker and Emscripten's virtual FS
<br>
Nothing is uploaded to a server!

Minimal files to play:

* `紅魔郷IN.DAT`
* `紅魔郷MD.DAT`
* `紅魔郷ST.DAT`
* `紅魔郷TL.DAT`
* `紅魔郷CM.DAT`
* `紅魔郷ED.DAT`

_You can also optionally upload the game's folder to also provide BGM, which I recommend, but uploading the .DAT files is the minimum._

## Deployment

Deployed as a static site on Cloudflare Pages

```
npm run build
npx wrangler pages deploy dist --project-name=th06-wasm
```

## Preview

<img width="1875" height="1079" alt="image" src="https://github.com/user-attachments/assets/47329381-0e0a-4561-ab7b-0f9160edad22" />
<sub>I don't know why its not 60 FPS, but during testing it was 60.00 FPS. I suspect it's due to my system resources as at the time of screenshot, I am on a Whatsapp call.</sub>

<img width="1874" height="1075" alt="image" src="https://github.com/user-attachments/assets/cfa68147-08da-4a42-ae02-49b5775ddfcf" />

<img width="1877" height="1080" alt="image" src="https://github.com/user-attachments/assets/8234a127-9454-4e52-8e7d-7859b6f9f4bb" />
<sub> r u mia

Also, i'm planning to port other games aswell