"use client";

import React, { useMemo, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import hljs from "highlight.js/lib/common";
import { CheckIcon, CopyIcon } from "@/components/icons/Icons";
import type { ApiSource } from "@/lib/api";
import { splitInlineLists } from "@/lib/formatReply";
import { cn } from "@/lib/utils";

const FENCE = /(```[\s\S]*?(?:```|$))/;

/**
 * Turn citations like [1] into links to the matching web source (outside
 * code blocks only). They render as small numbered chips (see `a` below).
 */
function linkCitations(text: string, sources?: ApiSource[]): string {
  if (!sources?.length) return text;
  return text
    .split(FENCE)
    .map((part) =>
      part.startsWith("```")
        ? part
        : part.replace(/\[(\d{1,2})\](?!\()/g, (match, n: string) => {
            const source = sources[Number(n) - 1];
            return source ? `[${n}](${source.url} "cite")` : match;
          })
    )
    .join("");
}

/**
 * Renders an AI reply as formatted text: headings, bold/italic, lists,
 * tables, quotes, links, inline code and code blocks with a copy button.
 */
export function MarkdownMessage({
  text,
  isTyping = false,
  sources,
}: {
  text: string;
  /** Shows the typing dot after the last bit of text. */
  isTyping?: boolean;
  /** Web sources, so [1]-style citations become links. */
  sources?: ApiSource[];
}) {
  return (
    <div className={cn("fallen-md", isTyping && "is-typing")}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {linkCitations(splitInlineLists(text), sources)}
      </Markdown>
    </div>
  );
}

const components: Components = {
  a: ({ children, href, title }) =>
    title === "cite" ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="fallen-cite" title={href}>
        {children}
      </a>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  table: ({ children }) => (
    <div className="fallen-table-wrap">
      <table>{children}</table>
    </div>
  ),
};

function CodeBlock({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  // react-markdown passes <pre><code className="language-js">…</code></pre>.
  const code = React.Children.toArray(children)[0] as
    | React.ReactElement<{ className?: string; children?: React.ReactNode }>
    | undefined;
  const language = code?.props.className?.replace("language-", "") ?? "";
  const source = String(code?.props.children ?? "").replace(/\n$/, "");

  // Colour the code. highlight.js escapes the text, so the HTML is safe.
  const highlighted = useMemo(() => {
    if (!language || !hljs.getLanguage(language)) return null;
    try {
      return hljs.highlight(source, { language, ignoreIllegals: true }).value;
    } catch {
      return null;
    }
  }, [language, source]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="fallen-code">
      <div className="fallen-code-header">
        <span>{language || "code"}</span>
        <button type="button" onClick={copy} aria-label="Copy code">
          {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre>
        {highlighted !== null ? (
          <code className="hljs" dangerouslySetInnerHTML={{ __html: highlighted }} />
        ) : (
          <code>{source}</code>
        )}
      </pre>
    </div>
  );
}
