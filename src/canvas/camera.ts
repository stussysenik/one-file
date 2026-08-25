// ---------------------------------------------------------------------------
// Camera — maps between world space and screen space. Pan + zoom.
// screen = world * zoom + offset
// world  = (screen - offset) / zoom
// ---------------------------------------------------------------------------

import { createSignal } from "solid-js";
import type { Vec2 } from "~/ecs/types";

export interface Camera {
  zoom: () => number;
  offset: () => Vec2;
  worldToScreen: (p: Vec2) => Vec2;
  screenToWorld: (p: Vec2) => Vec2;
  panBy: (delta: Vec2) => void;
  zoomAt: (screen: Vec2, factor: number) => void;
  reset: () => void;
}

export function createCamera(): Camera {
  const [zoom, setZoom] = createSignal(1);
  const [offset, setOffset] = createSignal<Vec2>({ x: 0, y: 0 });

  return {
    zoom,
    offset,
    worldToScreen: (p) => ({
      x: p.x * zoom() + offset().x,
      y: p.y * zoom() + offset().y,
    }),
    screenToWorld: (p) => ({
      x: (p.x - offset().x) / zoom(),
      y: (p.y - offset().y) / zoom(),
    }),
    panBy: (delta) =>
      setOffset((o) => ({ x: o.x + delta.x, y: o.y + delta.y })),
    zoomAt: (screen, factor) => {
      const z0 = zoom();
      const z1 = Math.min(4, Math.max(0.1, z0 * factor));
      if (z1 === z0) return;
      // keep the world point under `screen` stationary
      const wx = (screen.x - offset().x) / z0;
      const wy = (screen.y - offset().y) / z0;
      setOffset({ x: screen.x - wx * z1, y: screen.y - wy * z1 });
      setZoom(z1);
    },
    reset: () => {
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    },
  };
}
