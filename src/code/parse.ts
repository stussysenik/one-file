// ---------------------------------------------------------------------------
// Parser — lit source -> world mutations (the edit-back direction).
//
// The serializer emits a deterministic, depth-indented tree. We parse that
// back into a node tree and reconcile it positionally against the live world:
//   both present at index i -> update in place (style + text), recurse
//   parsed only                  -> spawn
//   live only                    -> remove
// This keeps positions of unchanged nodes while reflecting structural edits.
// ---------------------------------------------------------------------------

import { world, spawn, patchStyle, setText, remove } from "~/ecs/world";
import type { PrimitiveType, StyleProps } from "~/ecs/types";

interface ParsedNode {
  kind: PrimitiveType;
  style: StyleProps;
  text: string;
  children: ParsedNode[];
}

const TAG_TO_KIND: Record<string, PrimitiveType> = {
  div: "container",
  button: "button",
  p: "text",
};

export const DEFAULTS: StyleProps = {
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

function parseStyle(s: string): Partial<StyleProps> {
  const out: Record<string, string> = {};
  for (const decl of s.split(";")) {
    const [k, v] = decl.split(":").map((x) => x.trim());
    if (k && v) out[k] = v;
  }
  const p: Partial<StyleProps> = {};
  if (out["flex-direction"]) p.flexDirection = out["flex-direction"] as StyleProps["flexDirection"];
  if (out["justify-content"]) p.justifyContent = out["justify-content"] as StyleProps["justifyContent"];
  if (out["align-items"]) p.alignItems = out["align-items"] as StyleProps["alignItems"];
  if (out["gap"]) p.gap = parseInt(out["gap"]) || 0;
  if (out["padding"]) p.padding = parseInt(out["padding"]) || 0;
  if (out["background"]) p.background = out["background"];
  if (out["color"]) p.color = out["color"];
  if (out["border-radius"]) p.borderRadius = parseInt(out["border-radius"]) || 0;
  if (out["font-size"]) p.fontSize = parseInt(out["font-size"]) || 14;
  if (out["font-weight"])
    p.fontWeight = (parseInt(out["font-weight"]) as StyleProps["fontWeight"]) || 400;
  return p;
}

/** Pull the lines between html\` and its closing backtick. */
export function extractBody(source: string): string[] {
  const start = source.indexOf("html`");
  if (start === -1) return [];
  const bodyStart = source.indexOf("\n", start);
  const end = source.lastIndexOf("`");
  if (end <= bodyStart) return [];
  return source
    .slice(bodyStart + 1, end)
    .split("\n")
    .filter((l) => l.trim());
}

const LEAF_RE = /^(\s*)<(\w+)\s+style="([^"]*)">(.*)$/;
const OPEN_RE = /^(\s*)<(\w+)\s+style="([^"]*)">$/;

function parseLines(lines: string[]): ParsedNode[] {
  const roots: ParsedNode[] = [];
  const stack: { node: ParsedNode; indent: number }[] = [];

  for (const line of lines) {
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();

    if (trimmed.startsWith("</")) {
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      continue;
    }

    let m = line.match(LEAF_RE);
    let text = "";
    let isOpen = false;
    if (m && !m[4].startsWith("</")) {
      text = unescapeHtml(m[4].replace(/<\/\w+>$/, ""));
    } else {
      m = line.match(OPEN_RE);
      isOpen = !!m;
    }
    if (!m) continue;

    const kind = TAG_TO_KIND[m[2]] ?? "container";
    const node: ParsedNode = {
      kind,
      style: { ...DEFAULTS, ...parseStyle(m[3]) },
      text,
      children: [],
    };

    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    if (stack.length === 0) roots.push(node);
    else stack[stack.length - 1].node.children.push(node);
    if (isOpen) stack.push({ node, indent });
  }
  return roots;
}

function unescapeHtml(s: string): string {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

/** Reconcile parsed nodes against the live children of `parent`. */
function reconcile(parsed: ParsedNode[], liveIds: number[], parent: number | null): void {
  const max = Math.max(parsed.length, liveIds.length);
  for (let i = 0; i < max; i++) {
    const p = parsed[i];
    const live = liveIds[i];
    if (p && live != null) {
      patchStyle(live, p.style);
      setText(live, p.text);
      reconcile(p.children, world.children[live] ?? [], live);
    } else if (p && live == null) {
      const id = spawn(p.kind, { x: 60, y: 60 }, parent);
      patchStyle(id, p.style);
      setText(id, p.text);
      reconcile(p.children, world.children[id] ?? [], id);
    } else if (!p && live != null) {
      remove(live);
    }
  }
}

/** Parse source and reconcile the whole world. */
export function parseToWorld(source: string): void {
  const parsed = parseLines(extractBody(source));
  reconcile(parsed, [...world.root], null);
}
