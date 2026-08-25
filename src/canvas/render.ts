// ---------------------------------------------------------------------------
// Render system — pure Canvas2D draw of the ECS world. No framework coupling;
// takes the world tables + camera and paints a frame. Called from a Solid
// render effect so it re-runs whenever world state changes.
// ---------------------------------------------------------------------------

import { world } from "~/ecs/world";
import type { Camera } from "./camera";
import type { Id, PrimitiveType, StyleProps } from "~/ecs/types";

const HANDLE = 7; // resize handle size (screen px)

export interface RenderOptions {
  selection: Id | null;
  hover: Id | null;
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  width: number,
  height: number,
  opts: RenderOptions,
): void {
  const z = cam.zoom();
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // apply camera transform
  ctx.translate(cam.offset().x, cam.offset().y);
  ctx.scale(z, z);

  drawGrid(ctx, width, height, cam);

  // draw root entities (and their children recursively)
  for (const id of world.root) drawEntity(ctx, id, opts);

  ctx.restore();

  // selection chrome is drawn in screen space (crisp at any zoom)
  if (opts.selection != null) drawSelection(ctx, cam, opts.selection);
}

// -- grid ------------------------------------------------------------------

function drawGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: Camera,
): void {
  const step = 40;
  const topLeft = cam.screenToWorld({ x: 0, y: 0 });
  const bottomRight = cam.screenToWorld({ x: w, y: h });
  ctx.lineWidth = 1 / cam.zoom();
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.beginPath();
  for (let x = Math.floor(topLeft.x / step) * step; x < bottomRight.x; x += step) {
    ctx.moveTo(x, topLeft.y);
    ctx.lineTo(x, bottomRight.y);
  }
  for (let y = Math.floor(topLeft.y / step) * step; y < bottomRight.y; y += step) {
    ctx.moveTo(topLeft.x, y);
    ctx.lineTo(bottomRight.x, y);
  }
  ctx.stroke();
}

// -- entity ----------------------------------------------------------------

function drawEntity(
  ctx: CanvasRenderingContext2D,
  id: Id,
  opts: RenderOptions,
): void {
  const pos = world.pos[id];
  const size = world.size[id];
  if (!pos || !size) return;
  const style = world.style[id];
  const kind = world.kind[id];

  paintBox(ctx, pos.x, pos.y, size.w, size.h, style, id === opts.hover);

  if (kind === "text" || kind === "button") {
    drawLabel(ctx, id, pos, size, style, kind);
  }

  // children
  for (const child of world.children[id] ?? []) drawEntity(ctx, child, opts);
}

function paintBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  s: StyleProps,
  hover: boolean,
): void {
  roundRect(ctx, x, y, w, h, s.borderRadius);
  ctx.fillStyle = s.background;
  ctx.fill();
  if (s.borderWidth > 0) {
    ctx.lineWidth = s.borderWidth;
    ctx.strokeStyle = hover ? "#7c5cff" : s.borderColor;
    ctx.stroke();
  }
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  id: Id,
  pos: { x: number; y: number },
  size: { w: number; h: number },
  s: StyleProps,
  kind: PrimitiveType,
): void {
  const text = world.text[id] ?? "";
  if (!text) return;
  ctx.fillStyle = s.color;
  ctx.font = `${kind === "button" ? 600 : s.fontWeight} ${s.fontSize}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, pos.x + size.w / 2, pos.y + size.h / 2);
}

// -- selection chrome ------------------------------------------------------

function drawSelection(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  id: Id,
): void {
  const pos = world.pos[id];
  const size = world.size[id];
  if (!pos || !size) return;
  const tl = cam.worldToScreen(pos);
  const br = cam.worldToScreen({ x: pos.x + size.w, y: pos.y + size.h });
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  ctx.save();
  ctx.strokeStyle = "#7c5cff";
  ctx.lineWidth = 2;
  ctx.strokeRect(tl.x, tl.y, w, h);

  // 8 resize handles
  ctx.fillStyle = "#0b0b0d";
  const corners: [number, number][] = [
    [tl.x, tl.y],
    [tl.x + w, tl.y],
    [tl.x, tl.y + h],
    [tl.x + w, tl.y + h],
    [tl.x + w / 2, tl.y],
    [tl.x + w / 2, tl.y + h],
    [tl.x, tl.y + h / 2],
    [tl.x + w, tl.y + h / 2],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx - HANDLE / 2, cy - HANDLE / 2, HANDLE, HANDLE);
    ctx.strokeRect(cx - HANDLE / 2, cy - HANDLE / 2, HANDLE, HANDLE);
  }
  ctx.restore();
}

// -- utils -----------------------------------------------------------------

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
