/**
 * A small, safe Markdown subset for day messages. It produces a plain data
 * tree that the interface renders as React elements, so raw HTML, scripts,
 * links, and images can never be injected: anything outside the subset is
 * shown as ordinary text.
 *
 * Supported:
 *   blank line            new paragraph
 *   single line break     kept as a line break (letters and poems)
 *   # Heading / ## Heading
 *   - item / * item / 1. item
 *   > quoted line
 *   ---                   divider
 *   **bold**  *italic*  _italic_   \* for a literal asterisk
 */

export type Inline = string | { type: "strong" | "em"; children: Inline[] } | { type: "br" };

export type Block =
  | { type: "p"; children: Inline[] }
  | { type: "heading"; level: 3 | 4; children: Inline[] }
  | { type: "ul" | "ol"; items: Inline[][] }
  | { type: "quote"; children: Inline[] }
  | { type: "hr" };

const ESCAPABLE = "\\*_#->+.`[]()!";
const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

/** Index of the closing delimiter, or -1. Content must not start/end with a space. */
function findClose(s: string, from: number, delim: string): number {
  if (from >= s.length || /\s/.test(s[from]!)) return -1;
  for (let i = from + 1; i < s.length; i++) {
    if (s[i] === "\\") {
      i++;
      continue;
    }
    if (!s.startsWith(delim, i) || /\s/.test(s[i - 1]!)) continue;
    // A single * or _ must not be half of a double delimiter.
    if (delim.length === 1 && (s[i + 1] === delim || s[i - 1] === delim)) continue;
    if (delim === "_" && isWordChar(s[i + 1])) continue;
    return i;
  }
  return -1;
}

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push(text);
    text = "";
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === "\\" && i + 1 < s.length && ESCAPABLE.includes(s[i + 1]!)) {
      text += s[++i];
      continue;
    }
    const double = s.startsWith("**", i) || s.startsWith("__", i) ? s.slice(i, i + 2) : null;
    if (double) {
      const close = findClose(s, i + 2, double);
      if (close > i + 2) {
        flush();
        out.push({ type: "strong", children: parseInline(s.slice(i + 2, close)) });
        i = close + 1;
        continue;
      }
    }
    if ((c === "*" || c === "_") && !double && !(c === "_" && isWordChar(s[i - 1]))) {
      const close = findClose(s, i + 1, c);
      if (close > i + 1) {
        flush();
        out.push({ type: "em", children: parseInline(s.slice(i + 1, close)) });
        i = close;
        continue;
      }
    }
    text += c;
  }
  flush();
  return out;
}

/** Lines joined with line breaks. */
function linesInline(lines: string[]): Inline[] {
  return lines.flatMap((line, i) => (i === 0 ? parseInline(line) : [{ type: "br" } as const, ...parseInline(line)]));
}

type LineKind =
  | { kind: "blank" }
  | { kind: "hr" }
  | { kind: "heading"; level: 3 | 4; text: string }
  | { kind: "ul" | "ol"; text: string }
  | { kind: "quote"; text: string }
  | { kind: "text"; text: string };

function classify(raw: string): LineKind {
  const line = raw.trim();
  if (!line) return { kind: "blank" };
  if (/^([-*_])(\s*\1){2,}$/.test(line)) return { kind: "hr" };
  const heading = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
  if (heading) return { kind: "heading", level: heading[1]!.length === 1 ? 3 : 4, text: heading[2]! };
  const ul = /^[-*+]\s+(.*)$/.exec(line);
  if (ul) return { kind: "ul", text: ul[1]! };
  const ol = /^\d{1,3}[.)]\s+(.*)$/.exec(line);
  if (ol) return { kind: "ol", text: ol[1]! };
  const quote = /^>\s?(.*)$/.exec(line);
  if (quote) return { kind: "quote", text: quote[1]! };
  return { kind: "text", text: line };
}

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  type Group = { kind: "text" | "quote" | "ul" | "ol"; lines: string[] };
  let group = null as Group | null;
  const close = () => {
    if (!group) return;
    if (group.kind === "text") blocks.push({ type: "p", children: linesInline(group.lines) });
    else if (group.kind === "quote") blocks.push({ type: "quote", children: linesInline(group.lines) });
    else blocks.push({ type: group.kind, items: group.lines.map(parseInline) });
    group = null;
  };

  for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
    const line = classify(raw);
    if (line.kind === "blank") {
      close();
    } else if (line.kind === "hr") {
      close();
      blocks.push({ type: "hr" });
    } else if (line.kind === "heading") {
      close();
      blocks.push({ type: "heading", level: line.level, children: parseInline(line.text) });
    } else {
      if (group?.kind !== line.kind) {
        close();
        group = { kind: line.kind, lines: [] };
      }
      group.lines.push(line.text);
    }
  }
  close();
  return blocks;
}
