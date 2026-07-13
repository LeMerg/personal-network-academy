import type { ComponentProps, ReactNode } from "react";
import { isValidElement } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import {
  Target,
  Info,
  Lightbulb,
  AlertTriangle,
  XCircle,
  FlaskConical,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import { remarkCallouts } from "@/lib/remarkCallouts";
import { Mermaid } from "./Mermaid";

interface CalloutStyle {
  title: string;
  icon: LucideIcon;
  container: string;
  heading: string;
}

const CALLOUTS: Record<string, CalloutStyle> = {
  objectifs: {
    title: "Objectifs de la leçon",
    icon: Target,
    container: "border-indigo-500/40 bg-indigo-500/10",
    heading: "text-indigo-300",
  },
  info: {
    title: "À savoir",
    icon: Info,
    container: "border-sky-500/40 bg-sky-500/10",
    heading: "text-sky-300",
  },
  astuce: {
    title: "Astuce",
    icon: Lightbulb,
    container: "border-emerald-500/40 bg-emerald-500/10",
    heading: "text-emerald-300",
  },
  attention: {
    title: "Attention",
    icon: AlertTriangle,
    container: "border-amber-500/40 bg-amber-500/10",
    heading: "text-amber-300",
  },
  erreur: {
    title: "Erreur fréquente",
    icon: XCircle,
    container: "border-rose-500/40 bg-rose-500/10",
    heading: "text-rose-300",
  },
  exemple: {
    title: "Exemple concret",
    icon: FlaskConical,
    container: "border-cyan-500/40 bg-cyan-500/10",
    heading: "text-cyan-300",
  },
  resume: {
    title: "Résumé",
    icon: ListChecks,
    container: "border-violet-500/40 bg-violet-500/10",
    heading: "text-violet-300",
  },
};

function Callout({ name, children }: { name: string; children: ReactNode }) {
  const style = CALLOUTS[name] ?? CALLOUTS.info;
  const Icon = style.icon;
  return (
    <div className={`my-5 rounded-xl border p-4 ${style.container}`}>
      <div className={`mb-1 flex items-center gap-2 text-sm font-semibold ${style.heading}`}>
        <Icon size={16} />
        {style.title}
      </div>
      <div className="[&>p]:my-1.5 [&>ul]:my-1.5">{children}</div>
    </div>
  );
}

type DivProps = ComponentProps<"div"> & { "data-callout"?: string };
type PreProps = ComponentProps<"pre">;

function extractText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    return extractText(props.children);
  }
  return "";
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkDirective, remarkCallouts]}
        components={{
          div: (props: DivProps) => {
            const callout = props["data-callout"];
            if (callout) return <Callout name={callout}>{props.children}</Callout>;
            return <div {...props} />;
          },
          pre: (props: PreProps) => {
            const child = Array.isArray(props.children) ? props.children[0] : props.children;
            if (isValidElement(child)) {
              const childProps = child.props as { className?: string; children?: ReactNode };
              if (childProps.className?.includes("language-mermaid")) {
                return <Mermaid code={extractText(childProps.children)} />;
              }
            }
            return <pre>{props.children}</pre>;
          },
          table: (props: ComponentProps<"table">) => (
            <div className="my-4 overflow-x-auto">
              <table {...props} />
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
