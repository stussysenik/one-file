// ---------------------------------------------------------------------------
// Serializer — world -> lit component source.
//
// Emits a single-file lit web component using `html` tagged templates and the
// style map lit expects. This is the "real code" the code panel shows, and the
// same shape the one-file export wraps in a standalone HTML document.
// ---------------------------------------------------------------------------

import { world } from "~/ecs/world";
import type { Id, PrimitiveType, StyleProps } from "~/ecs/types";

const INDENT = "  ";

/** A minimal CSS style-string from our StyleProps model. */
function styleToString(s: StyleProps): string {
  const entries: string[] = [
    `display: ${s.display}`,
    `flex-direction: ${s.flexDirection}`,
    `justify-content: ${s.justifyContent}`,
    `align-items: ${s.alignItems}`,
    `gap: ${s.gap}px`,
    `padding: ${s.padding}px`,
    `background: ${s.background}`,
    `color: ${s.color}`,
    `border-radius: ${s.borderRadius}px`,
    `border: ${s.borderWidth}px solid ${s.borderColor}`,
    `font-size: ${s.fontSize}px`,
    `font-weight: ${s.fontWeight}`,
  ];
  return entries.join("; ");
}

function tagFor(kind: PrimitiveType): string {
  switch (kind) {
    case "container":
      return "div";
    case "button":
      return "button";
    case "text":
      return "p";
  }
}

function renderNode(id: Id, depth: number): string {
  const pad = INDENT.repeat(depth);
  const kind = world.kind[id];
  const tag = tagFor(kind);
  const style = styleToString(world.style[id]);
  const children = world.children[id] ?? [];

  if (children.length === 0) {
    const text = escapeHtml(world.text[id] ?? "");
    return `${pad}<${tag} style="${style}">${text}</${tag}>`;
  }

  const inner = children.map((c) => renderNode(c, depth + 1)).join("\n");
  return `${pad}<${tag} style="${style}">\n${inner}\n${pad}</${tag}>`;
}

/** The component body (just the tree of nodes). */
export function serializeBody(): string {
  return world.root.map((id) => renderNode(id, 2)).join("\n");
}

/** The full lit component source. */
export function serializeComponent(name = "MyComponent"): string {
  const body = serializeBody();
  return `import { LitElement, html, css } from "https://cdn.jsdelivr.net/gh/lit/dist@3/core/lit-core.min.js";

export class ${name} extends LitElement {
  static styles = css\`:host { display: block; }\`;

  render() {
    return html\`
${body}
\`;
  }
}

customElements.define("${dashCase(name)}", ${name});
`;

  function dashCase(s: string): string {
    return s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
