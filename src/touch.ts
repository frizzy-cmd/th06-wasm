import type { EmModule } from "./wasm";

const UP = 16, DOWN = 32, LEFT = 64, RIGHT = 128;
const DEAD = 14;

export const isTouch = () => matchMedia("(pointer: coarse)").matches;

export function initTouch(mod: EmModule): void {
  if (!isTouch()) return;

  const root = document.getElementById("touch")!;
  const zone = document.getElementById("stick-zone")!;
  const stick = document.getElementById("stick")!;
  const nub = stick.firstElementChild as HTMLElement;
  const autoBtn = document.getElementById("auto-btn")!;

  const held = new Map<number, number>();
  let auto = true;
  let dir = 0;
  let finger: number | null = null;
  let ox = 0, oy = 0;

  const send = () => {
    let m = dir;
    for (const b of held.values()) m |= b;
    mod.ccall("set_touch", null, ["number", "number"], [m, auto ? 1 : 0]);
  };

  const move = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    const dx = e.clientX - ox, dy = e.clientY - oy;
    const len = Math.hypot(dx, dy);

    dir = 0;
    if (len > DEAD) {
      // 0.38 ~ sin(22.5) 
      // gives 8 even slices
      if (dx / len > 0.38) dir |= RIGHT;
      if (dx / len < -0.38) dir |= LEFT;
      if (dy / len > 0.38) dir |= DOWN;
      if (dy / len < -0.38) dir |= UP;
    }

    const k = Math.min(1, 40 / (len || 1));
    nub.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    send();
  };

  const drop = () => {
    finger = null;
    dir = 0;
    stick.style.display = "none";
  };

  zone.addEventListener("pointerdown", (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    zone.setPointerCapture(finger);
    ox = e.clientX;
    oy = e.clientY;
    const r = zone.getBoundingClientRect();
    stick.style.left = `${ox - r.left}px`;
    stick.style.top = `${oy - r.top}px`;
    stick.style.display = "block";
    nub.style.transform = "";
  });
  zone.addEventListener("pointermove", move);

  for (const ev of ["pointerup", "pointercancel"] as const) {
    zone.addEventListener(ev, (e) => {
      if (e.pointerId !== finger) return;
      drop();
      send();
    });
  }

  for (const btn of Array.from(root.querySelectorAll<HTMLElement>("[data-bit]"))) {
    btn.addEventListener("pointerdown", (e) => {
      btn.setPointerCapture(e.pointerId);
      held.set(e.pointerId, Number(btn.dataset.bit));
      send();
    });
    for (const ev of ["pointerup", "pointercancel"] as const) {
      btn.addEventListener(ev, (e) => {
        held.delete(e.pointerId);
        send();
      });
    }
  }

  autoBtn.addEventListener("click", () => {
    auto = !auto;
    autoBtn.classList.toggle("is-on", auto);
    send();
  });

  // Long press pops a context menu on Android
  root.addEventListener("contextmenu", (e) => e.preventDefault());

  // Switching apps eats the pointerup
  // keys would stick.
  document.addEventListener("visibilitychange", () => {
    held.clear();
    drop();
    send();
  });

  root.classList.add("on");
  send();
}
