// ---------------------------------------------------------------------------
// ECS type layer — pure data, no behavior. Systems read/write these tables.
// ---------------------------------------------------------------------------

export type Id = number;

export type PrimitiveType = "container" | "button" | "text";

export interface Vec2 {
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

/** Layout + visual style. A strict subset of CSS flexbox we can reason about. */
export interface StyleProps {
  // layout mode
  display: "flex" | "block";
  flexDirection: "row" | "column";
  justifyContent:
    | "flex-start"
    | "center"
    | "flex-end"
    | "space-between"
    | "space-around";
  alignItems: "flex-start" | "center" | "flex-end" | "stretch";
  gap: number;
  padding: number;
  // paint
  background: string;
  color: string;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  // text
  fontSize: number;
  fontWeight: 400 | 600 | 700;
}

export const DEFAULT_STYLE: StyleProps = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "flex-start",
  alignItems: "stretch",
  gap: 8,
  padding: 12,
  background: "#1c1c22",
  color: "#e8e8ec",
  borderRadius: 8,
  borderWidth: 1,
  borderColor: "#2a2a32",
  fontSize: 14,
  fontWeight: 400,
};

/** Component tables — each keyed by entity Id. All optional except `kind`. */
export interface World {
  nextId: number;
  kind: Record<Id, PrimitiveType>;
  pos: Record<Id, Vec2>;
  size: Record<Id, Size>;
  style: Record<Id, StyleProps>;
  text: Record<Id, string>;
  children: Record<Id, Id[]>;
  parent: Record<Id, Id | null>;
  root: Id[]; // top-level entities, z-ordered (last = top)
  selected: Id | null;
}

export function createWorld(): World {
  return {
    nextId: 1,
    kind: {},
    pos: {},
    size: {},
    style: {},
    text: {},
    children: {},
    parent: {},
    root: [],
    selected: null,
  };
}

export const SIZE_BY_KIND: Record<PrimitiveType, Size> = {
  container: { w: 240, h: 160 },
  button: { w: 120, h: 40 },
  text: { w: 160, h: 24 },
};

export const TEXT_BY_KIND: Record<PrimitiveType, string> = {
  container: "",
  button: "Button",
  text: "Text",
};
