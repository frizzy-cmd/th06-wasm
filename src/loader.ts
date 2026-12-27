// i hope this is self explanatory..
import { buildSlotMap, VerifiedArchive, ArchiveKey } from "./verify";
import { loadSaves, watchSaves } from "./saves";
import { initTouch } from "./touch";
import type { EmModule, Th06Factory } from "./wasm";

const SLOT_FILES: Record<number, string> = {
  0: "紅魔郷IN.DAT",
  1: "紅魔郷MD.DAT",
  2: "紅魔郷ST.DAT",
  3: "紅魔郷TL.DAT",
  4: "紅魔郷CM.DAT",
  5: "紅魔郷ED.DAT",
};

const WASM_SCRIPT_URL = "/dist/th06.js";

let modPromise: Promise<EmModule> | null = null;
let scriptPromise: Promise<Th06Factory> | null = null;

function injectScript(src: string): Promise<Th06Factory> {
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<Th06Factory>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-th06-wasm="1"]`
    );
    if (existing) {
      const factory = window.createTh06Module ?? window.Module;
      if (factory) {
        resolve(factory);
        return;
      }
    }

    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.dataset.th06Wasm = "1";
    el.onload = () => {
      const factory = window.createTh06Module ?? window.Module;
      if (!factory) {
        reject(new Error("th06.js loaded but no module factory found on window !"));
        return;
      }
      resolve(factory);
    };
    el.onerror = () => reject(new Error(`Failed to load ! ${src}`));
    document.head.appendChild(el);
  });

  return scriptPromise;
}

async function loadTh06Module(canvas: HTMLCanvasElement): Promise<EmModule> {
  if (modPromise) return modPromise;

  modPromise = (async () => {
    const res = await fetch(WASM_SCRIPT_URL);
    if (!res.ok) throw new Error(`Failed to fetch ! ${WASM_SCRIPT_URL} (${res.status})`);
    const code = await res.text();

    const blob = new Blob([code], { type: "text/javascript" });
    const url = URL.createObjectURL(blob);
    try {
      const ns = (await import(/* @vite-ignore */ url)) as { default: Th06Factory };
      return await ns.default({
        canvas,
        locateFile: (file) => `/dist/${file}`,
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  })();

  return modPromise;
}

export async function bootGame(
  state: Record<ArchiveKey, VerifiedArchive>,
  canvas: HTMLCanvasElement,
  bgm: Map<string, File>
): Promise<void> {
  const slots = buildSlotMap(state);
  const mod = await loadTh06Module(canvas);

  for (const [slotStr, bytes] of Object.entries(slots)) {
    const slot = Number(slotStr);
    const fname = SLOT_FILES[slot];
    if (!fname) continue;

    mod.FS.writeFile(fname, bytes);
    const ptr = mod._malloc(bytes.length);
    try {
      mod.HEAPU8.set(bytes, ptr);
      const rc = mod.ccall(
        "mount_archive_slot",
        "number",
        ["number", "number", "number"],
        [slot, ptr, bytes.length]
      );
      if (rc !== 0) throw new Error(`slot ${slot} mount failed (${rc})`);
    } finally {
      mod._free(ptr);
    }
  }

  if (bgm.size) mod.FS.mkdir("bgm");
  for (const [nm, f] of bgm) {
    // these are huge!!
    // canOwn stops memfs from copying them again
    mod.FS.writeFile(`bgm/${nm}`, new Uint8Array(await f.arrayBuffer()), { canOwn: true });
  }

  const fnt = await fetch("/fonts/msgothic.ttc");
  if (!fnt.ok) throw new Error(`no font (${fnt.status})`);
  mod.FS.writeFile("msgothic.ttc", new Uint8Array(await fnt.arrayBuffer()));

  // before start_game reads the cfg
  loadSaves(mod);

  const started = mod.ccall("start_game", "number", [], []);
  if (started !== 0) throw new Error(`start_game failed (${started})`);
  watchSaves(mod);
  initTouch(mod);
}