// TODO:
// - Add a save export/import option
// - Add a notice if localStorage exceeds quota
// - Add gamepad support?
// - Put actual SHA-256 values in the .dat verification

import {
  ARCHIVE_SPECS,
  ArchiveKey,
  createInitialState,
  isGateReady,
  normName,
  VerifiedArchive,
  verifyHash,
} from "./verify";
import { GateElements, renderChecklist, setGateEnabled } from "./gate-ui";
import { bootGame } from "./loader";
import { isTouch } from "./touch";

const byNormName = new Map<string, ArchiveKey>();
for (const spec of ARCHIVE_SPECS) {
  byNormName.set(normName(spec.filename), spec.key);
}

const state: Record<ArchiveKey, VerifiedArchive> = createInitialState();
const worker = new Worker(new URL("./hash.worker.ts", import.meta.url), {
  type: "module",
});

const pending = new Map<
  string,
  { key: ArchiveKey; bytes: Uint8Array }
>();

let inflight = 0;
const bgm = new Map<string, File>();

function requiredEl<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

const ui: GateElements = {
  dropZone: requiredEl<HTMLElement>("drop-zone"),
  fileInput: requiredEl<HTMLInputElement>("file-input"),
  folderInput: requiredEl<HTMLInputElement>("folder-input"),
  checklist: requiredEl<HTMLElement>("checklist"),
  startBtn: requiredEl<HTMLButtonElement>("start-btn"),
  statusLine: requiredEl<HTMLElement>("status-line"),
};

const canvas = requiredEl<HTMLCanvasElement>("canvas");

const fullBtn = requiredEl<HTMLButtonElement>("full-btn");
fullBtn.addEventListener("click", async () => {
  // enter/space
  fullBtn.blur();
//   await requiredEl("screen").requestFullscreen();
await goFull();
  // ESC pauses game
  // Hold ESC to leave fullscreen...........
  // I need to take a piss
  (navigator as any).keyboard?.lock(["Escape"]);
});

async function goFull(): Promise<void> {
  await (isTouch() ? requiredEl("screen") : canvas).requestFullscreen();
  if (isTouch()) (screen.orientation as any).lock?.("landscape").catch(() => {});
}

function syncUi(note?: string): void {
  renderChecklist(ui.checklist, state);
  const ready = isGateReady(state);
  const msg =
    note ??
    (ready
      ? `Ready to load! ${bgm.size} tracks found!`
      : "If fullscreened, press and hold ESC to exit.");
  setGateEnabled(ui, ready, inflight > 0, msg);
}

worker.onmessage = (ev: MessageEvent<{ id: string; sha256: string }>) => {
  const job = pending.get(ev.data.id);
  pending.delete(ev.data.id);
  inflight = Math.max(0, inflight - 1);
  if (!job) return;

  const spec = state[job.key].spec;
  state[job.key] = verifyHash(spec, job.bytes, ev.data.sha256);
  syncUi();
};

async function handleFiles(fileList: FileList | null): Promise<void> {
  if (!fileList) return;

  for (const file of Array.from(fileList)) {
    if (/^th06_\d\d\.wav$/i.test(file.name)) {
      bgm.set(file.name.toLowerCase(), file);
      continue;
    }

    const key = byNormName.get(normName(file.name));
    if (!key) continue; // skips thcrap, vpatch, etc etc etc

    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const id = `${key}-${crypto.randomUUID()}`;

    state[key] = { ...state[key], status: "checking", reason: undefined };
    inflight++;
    pending.set(id, { key, bytes });

    const copyForWorker = buf.slice(0);
    worker.postMessage({ id, buffer: copyForWorker }, [copyForWorker]);
  }

  syncUi(inflight > 0 ? "Hashing dats in worker.." : undefined);
}

ui.fileInput.addEventListener("change", () => void handleFiles(ui.fileInput.files));
ui.folderInput.addEventListener("change", () => void handleFiles(ui.folderInput.files));

ui.dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  ui.dropZone.classList.add("over");
});
ui.dropZone.addEventListener("dragleave", () => ui.dropZone.classList.remove("over"));
ui.dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  ui.dropZone.classList.remove("over");
  void handleFiles(e.dataTransfer?.files ?? null);
});

ui.startBtn.addEventListener("click", async () => {
  if (!isGateReady(state) || inflight > 0) return;
  ui.startBtn.disabled = true;
  // Has to happen before any await or the browser refuses
  if (isTouch()) void goFull();
  await bootGame(state, canvas, bgm);
});

syncUi();