import { visit } from "unist-util-visit";

interface DirectiveNode {
  type: string;
  name?: string;
  children?: unknown[];
  value?: string;
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
}

/**
 * Transforme les directives conteneur (:::astuce … :::) en <div data-callout="astuce">.
 * Les directives texte/feuille non voulues sont neutralisées en texte brut
 * pour éviter les faux positifs (deux-points en début de mot).
 */
export function remarkCallouts() {
  return (tree: unknown) => {
    visit(tree as never, (node: DirectiveNode) => {
      if (node.type === "containerDirective" && node.name) {
        node.data = node.data ?? {};
        node.data.hName = "div";
        node.data.hProperties = { "data-callout": node.name };
      } else if (node.type === "textDirective" || node.type === "leafDirective") {
        const mutable = node as DirectiveNode & { type: string };
        mutable.type = "text";
        mutable.value = `:${node.name ?? ""}`;
        delete mutable.children;
      }
    });
  };
}
