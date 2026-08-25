// ---------------------------------------------------------------------------
// CodePanel — the live, bidirectional lit source view.
//
// World changes (debounced) re-serialize into the textarea; textarea edits
// (debounced) parse back into the world. A simple ownership flag prevents the
// two directions from fighting each other.
// ---------------------------------------------------------------------------

import { createEffect, createSignal, onCleanup } from "solid-js";
import { world } from "~/ecs/world";
import { serializeComponent } from "./serialize";
import { parseToWorld } from "./parse";

export function CodePanel() {
  const [source, setSource] = createSignal(serializeComponent());
  const [editing, setEditing] = createSignal(false);
  let timer: number | undefined;

  // world -> source (when not actively typing)
  createEffect(() => {
    // subscribe to world
    void world.pos;
    void world.size;
    void world.style;
    void world.text;
    void world.children;
    void world.root;
    if (editing()) return;
    if (timer) clearTimeout(timer);
    timer = window.setTimeout(() => setSource(serializeComponent()), 150);
  });
  onCleanup(() => timer && clearTimeout(timer));

  // source -> world
  function onInput(value: string) {
    setEditing(true);
    setSource(value);
    if (timer) clearTimeout(timer);
    timer = window.setTimeout(() => {
      parseToWorld(value);
      setEditing(false);
    }, 400);
  }

  return (
    <div class="flex h-full w-full flex-col border-l border-border bg-panel">
      <div class="flex items-center justify-between border-b border-border px-3 py-2 text-xs text-text-dim">
        <span class="uppercase tracking-widest">lit source</span>
        <span class={editing() ? "text-accent" : "text-text-dim"}>
          {editing() ? "editing…" : "synced"}
        </span>
      </div>
      <textarea
        class="flex-1 resize-none bg-transparent p-3 font-mono text-[12px] leading-relaxed text-text outline-none"
        spellcheck={false}
        value={source()}
        onInput={(e) => onInput(e.currentTarget.value)}
      />
    </div>
  );
}
