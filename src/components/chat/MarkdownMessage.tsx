"use client";

import React, { useState } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CheckIcon, CopyIcon } from "@/components/icons/Icons";
import { splitInlineLists } from "@/lib/formatReply";
import { cn } from "@/lib/utils";

/**
 * Renders an AI reply as formatted text: headings, bold/italic, lists,
 * tables, quotes, links, inline code and code blocks with a copy button.
 */
export function MarkdownMessage({
  text,
  isTyping = false,
}: {
  text: string;
  /** Shows the typing dot after the last bit of text. */
  isTyping?: boolean;
}) {
  return (
    <div className={cn("fallen-md", isTyping && "is-typing")}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {splitInlineLists(text)}
      </Markdown>
    </div>
  );
}

const components: Components = {
  a: ({ children, href }) => (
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
        <code>{source}</code>
      </pre>
    </div>
  );
}
