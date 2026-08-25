// ---------------------------------------------------------------------------
// Toolbar — draggable primitive sources + camera controls. Drag a tool onto
// the canvas to spawn; click to drop at center.
// ---------------------------------------------------------------------------

import type { PrimitiveType } from "~/ecs/types";
import { downloadHtml } from "~/export/emit-html";

interface Props {
  onSpawn: (k: PrimitiveType) => void;
  zoom: number;
  onReset: () => void;
}

const TOOLS: { kind: PrimitiveType; label: string; icon: string }[] = [
  { kind: "container", label: "Container", icon: "▢" },
  { kind: "button", label: "Button", icon: "▣" },
  { kind: "text", label: "Text", icon: "𝐓" },
];

export function Toolbar(props: Props) {
  function onDragStart(e: DragEvent, k: PrimitiveType) {
    e.dataTransfer?.setData("application/x-primitive", k);
    e.dataTransfer!.effectAllowed = "copy";
    props.onSpawn(k);
  }

  return (
    <div class="pointer-events-auto absolute left-3 top-3 z-10 flex flex-col gap-2 rounded-xl border border-border bg-panel/90 p-2 backdrop-blur">
      <div class="px-1 pb-1 text-[10px] uppercase tracking-widest text-text-dim">
        Tools
      </div>
      {TOOLS.map((t) => (
        <button
          class="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-text transition hover:bg-panel-2"
          draggable
          onDragStart={(e) => onDragStart(e, t.kind)}
          onClick={() => props.onSpawn(t.kind)}
          title={`Drag to canvas · click to drop (${t.label})`}
        >
          <span class="grid h-6 w-6 place-items-center rounded bg-panel-2 text-text-dim">
            {t.icon}
          </span>
          {t.label}
        </button>
      ))}

      <button
        class="rounded-lg px-2 py-1.5 text-sm text-text transition hover:bg-panel-2"
        onClick={() => downloadHtml()}
        title="Export as standalone .html"
      >
        ⬇ Export .html
      </button>

      <div class="my-1 h-px bg-border" />

      <div class="flex items-center justify-between gap-2 px-1 text-xs text-text-dim">
        <span>{Math.round(props.zoom * 100)}%</span>
        <button
          class="rounded px-1.5 py-0.5 transition hover:bg-panel-2 hover:text-text"
          onClick={props.onReset}
          title="Reset view (⌘0)"
        >
          fit
        </button>
      </div>
    </div>
  );
}
