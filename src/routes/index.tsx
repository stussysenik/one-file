import { Canvas } from "~/canvas/Canvas";
import { CodePanel } from "~/code/CodePanel";

export default function Home() {
  return (
    <main class="flex h-screen w-screen overflow-hidden bg-surface text-text">
      <div class="relative flex-1 min-w-0">
        <Canvas />
      </div>
      <div class="w-[360px] shrink-0">
        <CodePanel />
      </div>
    </main>
  );
}
