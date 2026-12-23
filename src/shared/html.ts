import { selectAll } from "css-select";
import type { AnyNode, Element } from "domhandler";
import { textContent } from "domutils";
import { parseDocument } from "htmlparser2";

export function parseHtml(html: string) {
  const document = parseDocument(html);
  const all = (selector: string) => selectAll<AnyNode, Element>(selector, document);

  return {
    all,
    attr: (selector: string, name: string): string | undefined => all(selector)[0]?.attribs[name],
    text: (selector: string) => textContent(all(selector)),
  };
}

export type HtmlPage = ReturnType<typeof parseHtml>;
