import { useEffect, useState } from "react";

let seq = 0;

export function Mermaid({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;
    const id = `pna-mermaid-${++seq}`;
    void import("mermaid").then(async (mod) => {
      const mermaid = mod.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
        themeVariables: {
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          fontSize: "14px",
        },
      });
      try {
        const rendered = await mermaid.render(id, code.trim());
        if (active) setSvg(rendered.svg);
      } catch (err) {
        if (active) setError(String(err));
        document.getElementById(`d${id}`)?.remove();
      }
    });
    return () => {
      active = false;
    };
  }, [code]);

  if (error) {
    return (
      <div className="my-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
        Schéma Mermaid invalide : {error}
      </div>
    );
  }
  return (
    <div
      className="my-4 min-w-0 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
