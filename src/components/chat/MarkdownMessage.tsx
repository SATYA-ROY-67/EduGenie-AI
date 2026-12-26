import { memo, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import "katex/dist/katex.min.css";

/** Pull plain text back out of highlighted React children, for the copy button. */
const textOf = (node: ReactNode): string => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
};

const CodeBlock = ({ language, children }: { language: string; children: ReactNode }) => {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    const ok = await copyText(textOf(children).replace(/\n$/, ""));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="not-prose group/code mb-7 mt-4 overflow-hidden rounded-2xl bg-code shadow-[0_6px_0_hsl(var(--code-border)),0_18px_24px_-14px_hsl(var(--shade)/0.5)]">
      <div className="flex items-center justify-between border-b border-code-border bg-code-header px-3 py-1.5">
        <span className="font-mono text-xs lowercase tracking-wide text-code-muted">
          {language || "code"}
        </span>
        <button
          onClick={onCopy}
          className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-code-muted transition-colors hover:bg-white/10 hover:text-code-foreground"
          aria-label="Copy code"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-code-foreground">
        <code className="hljs font-mono">{children}</code>
      </pre>
    </div>
  );
};

const components: Components = {
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children, node }) => {
    const match = /language-(\w+)/.exec(className ?? "");
    // A fenced block has a language class or spans multiple lines.
    const isBlock =
      !!match ||
      (node?.position && node.position.start.line !== node.position.end.line) ||
      String(textOf(children)).includes("\n");
    if (isBlock) return <CodeBlock language={match?.[1] ?? ""}>{children}</CodeBlock>;
    return (
      <code className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.85em] text-secondary-foreground before:content-none after:content-none">
        {children}
      </code>
    );
  },
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="not-prose slab mb-6 mt-5 overflow-x-auto rounded-2xl">
      <table className="w-full border-collapse text-sm [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_th]:bg-secondary/60 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold">
        {children}
      </table>
    </div>
  ),
};

/**
 * Many models write LaTeX as \( … \) and \[ … \]. remark-math only reads
 * $…$ and $$…$$, so convert those first (outside code fences).
 * Inside list items the extra blank lines are harmless.
 */
const normaliseMath = (text: string) =>
  text
    .split(/(```[\s\S]*?(?:```|$))/g)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part
            .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `\n$$\n${m.trim()}\n$$\n`)
            // "$$x$$" written on one line should still show as a centred block.
            .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => `\n$$\n${m.trim()}\n$$\n`)
            .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`),
    )
    .join("");

const MarkdownMessage = ({ content, streaming }: { content: string; streaming?: boolean }) => (
  <div className={`edu-prose ${streaming ? "is-streaming" : ""} prose max-w-none prose-blockquote:before:content-none prose-blockquote:after:content-none [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none dark:prose-invert prose-headings:font-display prose-headings:font-bold prose-headings:text-foreground prose-p:leading-7 prose-strong:text-foreground prose-li:my-0.5 prose-li:marker:text-primary prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-blockquote:border-l-primary/50 prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:text-muted-foreground prose-hr:border-border `}>
    <ReactMarkdown
      remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: true }]]}
      rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }], [rehypeHighlight, { detect: false, ignoreMissing: true }]]}
      components={components}
    >
      {normaliseMath(content)}
    </ReactMarkdown>
  </div>
);

export default memo(MarkdownMessage);
