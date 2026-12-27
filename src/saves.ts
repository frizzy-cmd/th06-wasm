import type { EmModule } from "./wasm";

const KEY = "th06-saves";
const BASE = ["score.dat", "東方紅魔郷.cfg"];

export function loadSaves(mod: EmModule): void {   
  // Game expects the folder to be there for old replays.
  try { mod.FS.mkdir("replay"); } catch {}

  try {
    const sv: Record<string, string> = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    for (const [p, b64] of Object.entries(sv)) {
      mod.FS.writeFile(p, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
    }
  } catch (e) {
    console.warn("couldn't restore saves", e);
  }
}

export function watchSaves(mod: EmModule): void {
  let prev = "";

  const dump = () => {
    const paths = [...BASE];
    for (const n of mod.FS.readdir("replay")) {
      if (n.endsWith(".rpy")) paths.push(`replay/${n}`);
    }

    const sv: Record<string, string> = {};
    for (const p of paths) {
      try {
        // not fromCharCode(...buf) 
        const raw = Array.from(mod.FS.readFile(p), (b) => String.fromCharCode(b)).join("");
        sv[p] = btoa(raw);
      } catch {} // no score.dat until the first result screen
    }

    const str = JSON.stringify(sv);
    if (str === prev) return;
    try {
      localStorage.setItem(KEY, str);
      prev = str;
    } catch (e) {
      console.warn("Save didn't fit", e);
    }
  };

  setInterval(dump, 3000);
  addEventListener("pagehide", dump);
}

// I have no idea if saving works or not. So this is just a assumption, it doesnt give out any errors though
// 27/12/2026