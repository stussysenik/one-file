// ---------------------------------------------------------------------------
// One-file export — world -> standalone .html.
//
// Wraps the lit component (from serialize) in a self-contained document that
// loads lit 3 and Tailwind (Play CDN) from CDNs. The result opens and runs in
// any browser with no build step: the "one file = full app" guarantee.
// ---------------------------------------------------------------------------

import { serializeBody } from "~/code/serialize";

const LIT_CDN =
  "https://cdn.jsdelivr.net/gh/lit/dist@3/core/lit-core.min.js";

export function emitHtml(name = "MyComponent"): string {
  const body = serializeBody();
  const tag = dashCase(name);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${name}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      :host, body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; }
    </style>
  </head>
  <body class="min-h-screen bg-zinc-950 text-zinc-100 p-8">
    <${tag}></${tag}>

    <script type="module">
      import { LitElement, html, css } from "${LIT_CDN}";

      export class ${name} extends LitElement {
        static styles = css\`:host { display: block; }\`;

        render() {
          return html\`
${body}
\`;
        }
      }

      customElements.define("${tag}", ${name});
    </script>
  </body>
</html>
`;
}

function dashCase(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

/** Trigger a browser download of the current world as a .html file. */
export function downloadHtml(name = "MyComponent"): void {
  const html = emitHtml(name);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${dashCase(name)}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
