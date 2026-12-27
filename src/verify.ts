export type ArchiveKey = "IN" | "MD" | "ST" | "CM" | "ED" | "TL";
export type FileStatus = "missing" | "checking" | "ready" | "mismatch";

export interface ArchiveSpec {
  key: ArchiveKey;
  filename: string;
  required: boolean;
  slot?: 0 | 1 | 2 | 3 | 4 | 5;
  allowedSha256: string[];
}

export interface VerifiedArchive {
  spec: ArchiveSpec;
  status: FileStatus;
  sha256?: string;
  bytes?: Uint8Array;
  reason?: string;
}

export const ARCHIVE_SPECS: ArchiveSpec[] = [
  { key: "IN", filename: "紅魔郷IN.DAT", required: true, slot: 0, allowedSha256: [] },
  { key: "MD", filename: "紅魔郷MD.DAT", required: true, slot: 1, allowedSha256: [] },
  { key: "ST", filename: "紅魔郷ST.DAT", required: true, slot: 2, allowedSha256: [] },
  { key: "CM", filename: "紅魔郷CM.DAT", required: true, slot: 4, allowedSha256: [] },
  { key: "ED", filename: "紅魔郷ED.DAT", required: true, slot: 5, allowedSha256: [] },
  //
  { key: "TL", filename: "紅魔郷TL.DAT", required: true, slot: 3, allowedSha256: [] },
];

export function normName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? name;
  return base.trim().normalize("NFC").toUpperCase();
}

export function createInitialState(): Record<ArchiveKey, VerifiedArchive> {
  const out = {} as Record<ArchiveKey, VerifiedArchive>;
  for (const spec of ARCHIVE_SPECS) {
    out[spec.key] = { spec, status: "missing" };
  }
  return out;
}

export function isGateReady(state: Record<ArchiveKey, VerifiedArchive>): boolean {
  return ARCHIVE_SPECS.every((spec) => !spec.required || state[spec.key].status === "ready");
}

export function buildSlotMap(
  state: Record<ArchiveKey, VerifiedArchive>
): Record<number, Uint8Array> {
  const slots: Record<number, Uint8Array> = {};
  for (const spec of ARCHIVE_SPECS) {
    const entry = state[spec.key];
    if (spec.slot !== undefined && entry.status === "ready" && entry.bytes) {
      slots[spec.slot] = entry.bytes;
    }
  }
  return slots;
}

export function verifyHash(
  spec: ArchiveSpec,
  bytes: Uint8Array,
  sha256: string
): VerifiedArchive {
  const hex = sha256.toLowerCase();
  const allowlist = spec.allowedSha256.map((h) => h.toLowerCase());

  if (allowlist.length > 0 && !allowlist.includes(hex)) {
    return {
      spec,
      status: "mismatch",
      sha256: hex,
      reason: "hash mismatch",
    };
  }

  return {
    spec,
    status: "ready",
    sha256: hex,
    bytes,
  };
}