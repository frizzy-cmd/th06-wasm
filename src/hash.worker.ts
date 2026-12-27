/// <reference lib="webworker" />

export interface HashRequest {
  id: string;
  buffer: ArrayBuffer;
}

export interface HashResponse {
  id: string;
  sha256: string;
}

const workerScope = self as DedicatedWorkerGlobalScope;

workerScope.onmessage = async (ev: MessageEvent<HashRequest>) => {
  const { id, buffer } = ev.data;
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const view = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < view.length; i++) {
    hex += view[i].toString(16).padStart(2, "0");
  }
  const msg: HashResponse = { id, sha256: hex };
  workerScope.postMessage(msg);
};