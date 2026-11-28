import { Fragment, type ReactNode } from "react";
import { parseMarkdown, type Inline } from "@/lib/content/markdown";

/** Renders a day message from the safe Markdown subset as React elements (never raw HTML). */
export function MessageBody({ source }: { source: string }) {
  return (
    <>
      {parseMarkdown(source).map((block, i) => {
        switch (block.type) {
          case "p":
            return <p key={i}>{inlines(block.children)}</p>;
          case "heading":
            return block.level === 3 ? <h3 key={i}>{inlines(block.children)}</h3> : <h4 key={i}>{inlines(block.children)}</h4>;
          case "quote":
            return (
              <blockquote key={i}>
                <p>{inlines(block.children)}</p>
              </blockquote>
            );
          case "hr":
            return <hr key={i} />;
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{inlines(item)}</li>
                ))}
              </List>
            );
          }
        }
      })}
    </>
  );
}

function inlines(nodes: Inline[]): ReactNode {
  return nodes.map((node, i) => {
    if (typeof node === "string") return <Fragment key={i}>{node}</Fragment>;
    if (node.type === "br") return <br key={i} />;
    const Tag = node.type;
    return <Tag key={i}>{inlines(node.children)}</Tag>;
  });
}
