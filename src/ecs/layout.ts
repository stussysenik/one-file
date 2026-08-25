// ---------------------------------------------------------------------------
// Layout system — computes child positions/sizes for `container` entities.
//
// This is a minimal, correct flexbox implementation covering the subset we
// expose in StyleProps (row/column + justify/align/gap/padding). It is behind a
// narrow interface so it can be swapped for taffy-WASM (DioxusLabs/taffy) once
// its WASM bindings publish, without touching callers.
//
// Interface:
//   layout(world, id) — mutates pos/size of `id`'s children in place.
// ---------------------------------------------------------------------------

import { world } from "./world";
import type { Id, StyleProps } from "./types";

export function layout(id: Id): void {
  const containerStyle = world.style[id];
  const containerSize = world.size[id];
  if (!containerStyle || !containerSize) return;
  const children = world.children[id] ?? [];
  if (children.length === 0) return;

  const horizontal = containerStyle.flexDirection === "row";
  const pad = containerStyle.padding;
  const gap = containerStyle.gap;

  const innerW = containerSize.w - pad * 2;
  const innerH = containerSize.h - pad * 2;
  const mainSize = horizontal ? innerW : innerH;

  // sum of child main sizes + gaps
  const childMain = children.map((c) =>
    horizontal ? world.size[c].w : world.size[c].h,
  );
  const totalGap = gap * (children.length - 1);
  const totalMain = childMain.reduce((a, b) => a + b, 0) + totalGap;
  const crossSize = horizontal ? innerH : innerW;

  // free space after fixed-size children, distributed per justifyContent
  const free = Math.max(0, mainSize - totalMain);
  let cursor = pad;
  const { justifyContent } = containerStyle;

  let leading = 0;
  let between = 0;
  if (justifyContent === "center") leading = free / 2;
  else if (justifyContent === "flex-end") leading = free;
  else if (justifyContent === "space-between" && children.length > 1)
    between = free / (children.length - 1);
  else if (justifyContent === "space-around")
    between = free / children.length,
      leading = between / 2;

  cursor += leading;

  children.forEach((c, i) => {
    const cs = world.size[c];
    const cm = childMain[i];

    // main-axis position
    const mainPos = cursor;
    cursor += cm + (i < children.length - 1 ? gap + (justifyContent.startsWith("space") ? between : 0) : 0);

    // cross-axis position per alignItems
    const cc = horizontal ? cs.h : cs.w;
    let crossPos = pad;
    const { alignItems } = containerStyle;
    if (alignItems === "center") crossPos = pad + (crossSize - cc) / 2;
    else if (alignItems === "flex-end") crossPos = pad + crossSize - cc;
    else if (alignItems === "stretch") {
      // stretch cross to fill
      if (horizontal) world.size[c].h = crossSize;
      else world.size[c].w = crossSize;
    }

    if (horizontal) {
      world.pos[c].x = mainPos;
      world.pos[c].y = crossPos;
    } else {
      world.pos[c].x = crossPos;
      world.pos[c].y = mainPos;
    }

    // recurse
    layout(c);
  });
}

/** Layout the whole world (all roots). */
export function layoutAll(): void {
  for (const id of [...world.root]) layout(id);
}
