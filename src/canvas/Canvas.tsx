// ---------------------------------------------------------------------------
// Canvas — the infinite surface. Owns the camera, the rAF render loop, and the
// pointer interaction state machine:
//   idle -> (toolbar drag) -> spawning
//   idle -> (handle hit)   -> resizing
//   idle -> (body hit)     -> moving
//   idle -> (empty hit)    -> panning
// ---------------------------------------------------------------------------

import { onCleanup, onMount, createSignal } from "solid-js";
import {
  world,
  move,
  resize,
  select,
  spawn,
  pick,
} from "~/ecs/world";
import { layoutAll } from "~/ecs/layout";
import { createCamera } from "./camera";
import { renderFrame } from "./render";
import { handleAt, cursorFor, type Handle } from "./handles";
import { Toolbar } from "./Toolbar";
import type { PrimitiveType, Vec2 } from "~/ecs/types";

type Mode =
  | { kind: "idle" }
  | { kind: "panning"; last: Vec2 }
  | { kind: "moving"; id: number; grab: Vec2 }
  | {
      kind: "resizing";
      id: number;
      handle: Handle;
      origPos: Vec2;
      origSize: Vec2;
    }
  | { kind: "spawning"; primitive: PrimitiveType };

export function Canvas() {
  let canvas!: HTMLCanvasElement;
  const cam = createCamera();
  const [mode, setMode] = createSignal<Mode>({ kind: "idle" });
  const [hover, setHover] = createSignal<number | null>(null);
  const [tick, setTick] = createSignal(0);

  // -- sizing --------------------------------------------------------------
  let width = 0;
  let height = 0;
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    width = rect.width;
    height = rect.height;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    setTick((t) => t + 1);
  }

  // -- render loop ---------------------------------------------------------
  onMount(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    const loop = () => {
      tick();
      void world.pos;
      void world.size;
      void world.selected;
      layoutAll();
      renderFrame(ctx, cam, width, height, {
        selection: world.selected,
        hover: hover(),
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resizeCanvas);
    });
  });

  // -- pointer helpers -----------------------------------------------------
  const ptr = (e: { clientX: number; clientY: number }): Vec2 => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function onPointerDown(e: PointerEvent) {
    const screen = ptr(e);
    const w = cam.screenToWorld(screen);

    if (e.button === 1) {
      setMode({ kind: "panning", last: screen });
      return;
    }

    // handle hit on selected => resize
    if (world.selected != null) {
      const h = handleAt(screen, cam, world.selected);
      if (h) {
        const id = world.selected;
        setMode({
          kind: "resizing",
          id,
          handle: h,
          origPos: { ...world.pos[id] },
          origSize: { x: world.size[id].w, y: world.size[id].h },
        });
        return;
      }
    }

    // body hit => move + select
    const hit = pick(w);
    if (hit != null) {
      select(hit);
      setMode({
        kind: "moving",
        id: hit,
        grab: { x: w.x - world.pos[hit].x, y: w.y - world.pos[hit].y },
      });
      return;
    }

    // empty => pan
    select(null);
    setMode({ kind: "panning", last: screen });
  }

  function onPointerMove(e: PointerEvent) {
    const screen = ptr(e);
    const w = cam.screenToWorld(screen);
    const m = mode();

    if (m.kind === "idle") {
      if (world.selected != null) {
        canvas.style.cursor = cursorFor(handleAt(screen, cam, world.selected));
      } else {
        const hit = pick(w);
        setHover(hit);
        canvas.style.cursor = hit != null ? "move" : "default";
      }
      return;
    }

    if (m.kind === "panning") {
      cam.panBy({ x: screen.x - m.last.x, y: screen.y - m.last.y });
      setMode({ kind: "panning", last: screen });
      return;
    }

    if (m.kind === "moving") {
      move(m.id, { x: w.x - m.grab.x, y: w.y - m.grab.y });
      setTick((t) => t + 1);
      return;
    }

    if (m.kind === "resizing") {
      applyResize(m, w);
      setTick((t) => t + 1);
      return;
    }
  }

  function onPointerUp(e: PointerEvent) {
    const m = mode();
    if (m.kind === "spawning") {
      const screen = ptr(e);
      const w = cam.screenToWorld(screen);
      const size = kindSize(m.primitive);
      spawn(m.primitive, { x: w.x - size.x / 2, y: w.y - size.y / 2 });
      setTick((t) => t + 1);
    }
    setMode({ kind: "idle" });
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    cam.zoomAt(ptr(e), e.deltaY < 0 ? 1.1 : 1 / 1.1);
    setTick((t) => t + 1);
  }

  function beginSpawn(k: PrimitiveType) {
    setMode({ kind: "spawning", primitive: k });
  }

  return (
    <div class="relative h-full w-full">
      <Toolbar onSpawn={beginSpawn} zoom={cam.zoom()} onReset={cam.reset} />
      <canvas
        ref={canvas}
        class="absolute inset-0 h-full w-full touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onWheel={onWheel}
      />
    </div>
  );
}

// -- resize math -----------------------------------------------------------

function kindSize(k: PrimitiveType): Vec2 {
  return k === "container" ? { x: 240, y: 160 } : k === "button" ? { x: 120, y: 40 } : { x: 160, y: 24 };
}

function applyResize(
  m: Extract<Mode, { kind: "resizing" }>,
  w: Vec2,
): void {
  const { origPos, origSize } = m;
  const handle = m.handle!;
  const dx = w.x - origPos.x;
  const dy = w.y - origPos.y;

  let x = origPos.x;
  let y = origPos.y;
  let nw = origSize.x;
  let nh = origSize.y;

  // horizontal
  if (handle.includes("l")) {
    nw = Math.max(20, origSize.x - dx);
    x = origPos.x + (origSize.x - nw);
  } else if (handle.includes("r")) {
    nw = Math.max(20, origSize.x + dx);
  }
  // vertical
  if (handle === "t" || handle === "tl" || handle === "tr") {
    nh = Math.max(16, origSize.y - dy);
    y = origPos.y + (origSize.y - nh);
  } else if (handle === "b" || handle === "bl" || handle === "br") {
    nh = Math.max(16, origSize.y + dy);
  }

  move(m.id, { x, y });
  resize(m.id, { w: nw, h: nh });
}
