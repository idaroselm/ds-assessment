/** Tiny, safe markdown renderer for question prompts (bold, inline code, lists, tables, paragraphs). */
function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function inline(s: string) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
}

/** Lists with one level of nesting: indented items become a sub-list of the item above. */
function list(lines: string[]) {
  const marker = /^\s*(-|\d+\.)\s/;
  const tag = (l: string) => (/^\s*\d+\./.test(l) ? "ol" : "ul");
  const items: { text: string; children: string[] }[] = [];
  for (const l of lines) {
    if (/^\s{2,}/.test(l) && items.length) items[items.length - 1].children.push(l);
    else items.push({ text: l, children: [] });
  }
  const li = items.map(({ text, children }) => {
    const sub = children.length
      ? `<${tag(children[0])}>${children.map((c) => `<li>${inline(c.replace(marker, ""))}</li>`).join("")}</${tag(children[0])}>`
      : "";
    return `<li>${inline(text.replace(marker, ""))}${sub}</li>`;
  });
  return `<${tag(lines[0])}>${li.join("")}</${tag(lines[0])}>`;
}

export function toHtml(md: string) {
  const blocks = md.trim().split(/\n\s*\n/);
  return blocks
    .map((b) => {
      const lines = b.split("\n");
      if (lines.every((l) => l.trim().startsWith("|"))) {
        const rows = lines.filter((l) => !/^\s*\|[\s|:-]+\|\s*$/.test(l));
        const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
        const [head, ...body] = rows;
        return `<table><thead><tr>${cells(head).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${body
          .map((r) => `<tr>${cells(r).map((c) => `<td>${c}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`;
      }
      if (lines.every((l) => /^\s*(-|\d+\.)\s/.test(l))) return list(lines);
      return `<p>${lines.map(inline).join("<br/>")}</p>`;
    })
    .join("");
}

export function Markdown({ text }: { text: string }) {
  return <div className="md" dangerouslySetInnerHTML={{ __html: toHtml(text) }} />;
}
