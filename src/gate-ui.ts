import { ARCHIVE_SPECS, ArchiveKey, VerifiedArchive } from "./verify";

export interface GateElements {
  dropZone: HTMLElement;
  fileInput: HTMLInputElement;
  folderInput: HTMLInputElement;
  checklist: HTMLElement;
  startBtn: HTMLButtonElement;
  statusLine: HTMLElement;
}

export function renderChecklist(
  el: HTMLElement,
  state: Record<ArchiveKey, VerifiedArchive>
): void {
  el.innerHTML = "";
  for (const spec of ARCHIVE_SPECS) {
    const entry = state[spec.key];
    const row = document.createElement("li");
    const tag = spec.required ? "req" : "opt";
    const extra = entry.reason ? ` (${entry.reason})` : "";
    row.textContent = `[${entry.status}] ${spec.filename} — ${tag}${extra}`;
    el.appendChild(row);
  }
}

export function setGateEnabled(
  ui: GateElements,
  ready: boolean,
  busy: boolean,
  msg: string
): void {
  ui.startBtn.disabled = !ready || busy;
  ui.statusLine.textContent = msg;
}