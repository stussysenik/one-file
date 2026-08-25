// ---------------------------------------------------------------------------
// World store — single source of truth. Solid createStore gives us fine-grained
// reactivity for free; systems subscribe to the slices they need.
// ---------------------------------------------------------------------------

import { createStore } from "solid-js/store";
import {
  createWorld,
  DEFAULT_STYLE,
  SIZE_BY_KIND,
  TEXT_BY_KIND,
  type Id,
  type PrimitiveType,
  type StyleProps,
  type Vec2,
  type World,
} from "./types";

const [world, setWorld] = createStore<World>(createWorld());

export { world, setWorld };

// -- helpers ---------------------------------------------------------------

function freshId(): Id {
  const id = world.nextId;
  setWorld("nextId", world.nextId + 1);
  return id;
}

// -- actions ---------------------------------------------------------------

export function spawn(
  kind: PrimitiveType,
  at: Vec2,
  parent: Id | null = null,
): Id {
  const id = freshId();
  const size = SIZE_BY_KIND[kind];
  setWorld("kind", id, kind);
  setWorld("pos", id, { ...at });
  setWorld("size", id, { ...size });
  setWorld("style", id, { ...DEFAULT_STYLE });
  setWorld("text", id, TEXT_BY_KIND[kind]);
  setWorld("children", id, []);
  setWorld("parent", id, parent);

  if (parent == null) {
    setWorld("root", (r) => [...r, id]);
  } else {
    setWorld("children", parent, (c) => [...c, id]);
  }
  return id;
}

export function remove(id: Id): void {
  const parent = world.parent[id];
  if (parent == null) {
    setWorld("root", (r) => r.filter((x) => x !== id));
  } else {
    setWorld("children", parent, (c) => c.filter((x) => x !== id));
  }
  // recurse into children
  for (const child of [...(world.children[id] ?? [])]) remove(child);
  // drop tables
  setWorld("kind", id, undefined as never);
  setWorld("pos", id, undefined as never);
  setWorld("size", id, undefined as never);
  setWorld("style", id, undefined as never);
  setWorld("text", id, undefined as never);
  setWorld("children", id, undefined as never);
  setWorld("parent", id, undefined as never);
  if (world.selected === id) setWorld("selected", null);
}

export function move(id: Id, to: Vec2): void {
  setWorld("pos", id, { ...to });
}

export function resize(id: Id, to: { w: number; h: number }): void {
  setWorld("size", id, { w: Math.max(20, to.w), h: Math.max(16, to.h) });
}

export function patchStyle(id: Id, patch: Partial<StyleProps>): void {
  setWorld("style", id, (s) => ({ ...s, ...patch }));
}

export function setText(id: Id, text: string): void {
  setWorld("text", id, text);
}

export function select(id: Id | null): void {
  setWorld("selected", id);
}

/** Reparent `id` under `newParent` (null = root). Prevents cycles. */
export function reparent(id: Id, newParent: Id | null): void {
  if (id === newParent) return;
  if (newParent != null && isAncestor(id, newParent)) return;
  const oldParent = world.parent[id];
  if (oldParent === newParent) return;

  if (oldParent == null) {
    setWorld("root", (r) => r.filter((x) => x !== id));
  } else {
    setWorld("children", oldParent, (c) => c.filter((x) => x !== id));
  }

  if (newParent == null) {
    setWorld("root", (r) => [...r, id]);
  } else {
    setWorld("children", newParent, (c) => [...c, id]);
  }
  setWorld("parent", id, newParent);
}

function isAncestor(maybeAncestor: Id, of: Id): boolean {
  let cur = world.parent[of];
  while (cur != null) {
    if (cur === maybeAncestor) return true;
    cur = world.parent[cur];
  }
  return false;
}

/** Top-most entity whose box contains `point` (screen/world space). */
export function pick(point: Vec2, from: Id[] = world.root): Id | null {
  // iterate top-of-stack first (reverse)
  for (let i = from.length - 1; i >= 0; i--) {
    const id = from[i];
    const pos = world.pos[id];
    const size = world.size[id];
    if (
      point.x >= pos.x &&
      point.x <= pos.x + size.w &&
      point.y >= pos.y &&
      point.y <= pos.y + size.h
    ) {
      const childHit = pick(point, world.children[id]);
      return childHit ?? id;
    }
  }
  return null;
}
