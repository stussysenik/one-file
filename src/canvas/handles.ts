// ---------------------------------------------------------------------------
// Resize-handle hit testing in screen space. Returns which handle (if any) is
// under a screen point for the selected entity.
// ---------------------------------------------------------------------------

import { world } from "~/ecs/world";
import type { Camera } from "./camera";
import type { Id, Vec2 } from "~/ecs/types";

export type Handle =
  | "tl"
  | "tr"
  | "bl"
  | "br"
  | "t"
  | "b"
  | "l"
  | "r"
  | null;

const HANDLE = 7;
const HALF = HANDLE / 2;

export function handleAt(screen: Vec2, cam: Camera, id: Id): Handle {
  const pos = world.pos[id];
  const size = world.size[id];
  if (!pos || !size) return null;
  const tl = cam.worldToScreen(pos);
  const w = size.w * cam.zoom();
  const h = size.h * cam.zoom();
  const cx = screen.x;
  const cy = screen.y;

  const hits: [Handle, number, number][] = [
    ["tl", tl.x, tl.y],
    ["tr", tl.x + w, tl.y],
    ["bl", tl.x, tl.y + h],
    ["br", tl.x + w, tl.y + h],
    ["t", tl.x + w / 2, tl.y],
    ["b", tl.x + w / 2, tl.y + h],
    ["l", tl.x, tl.y + h / 2],
    ["r", tl.x + w, tl.y + h / 2],
  ];
  for (const [name, hx, hy] of hits) {
    if (cx >= hx - HALF && cx <= hx + HALF && cy >= hy - HALF && cy <= hy + HALF)
      return name;
  }
  return null;
}

/** CSS cursor for a given handle. */
export function cursorFor(handle: Handle): string {
  switch (handle) {
    case "tl":
    case "br":
      return "nwse-resize";
    case "tr":
    case "bl":
      return "nesw-resize";
    case "t":
    case "b":
      return "ns-resize";
    case "l":
    case "r":
      return "ew-resize";
    default:
      return "default";
  }
}
