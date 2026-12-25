"use client"

import type { ComponentPropsWithoutRef } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkBreaks from "remark-breaks"
import remarkGfm from "remark-gfm"
import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"

interface MessageMarkdownProps {
  content: string
}

const markdownComponents: Components = {
  p: ({ children }) => <p className="mb-4 text-[15px] leading-7 last:mb-0">{children}</p>,
  h1: ({ children }) => <h1 className="mb-3 mt-6 text-2xl font-display font-normal first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-6 text-xl font-display font-normal first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-5 text-lg font-display font-normal first:mt-0">{children}</h3>,
  h4: ({ children }) => <h4 className="mb-2 mt-4 font-display text-base font-normal first:mt-0">{children}</h4>,
  ul: ({ children }) => <ul className="mb-4 list-disc space-y-2 pl-6 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 list-decimal space-y-2 pl-6 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="pl-1 marker:text-muted-foreground">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 rounded-xl border-l-[6px] border-sky bg-muted/60 px-4 py-3 text-[15px] italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-6 border-border" />,
  a: ({ href, children }) => {
    if (!href) {
      return <span>{children}</span>
    }

    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-bold text-sky-ink underline decoration-2 underline-offset-4"
      >
        <span>{children}</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
    )
  },
  pre: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-2xl border-2 border-ink bg-[oklch(0.19_0.045_285)] text-zinc-50">
      <pre className="min-w-full p-4 text-[13px] leading-6 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[13px] [&_code]:font-normal [&_code]:text-zinc-50">
        {children}
      </pre>
    </div>
  ),
  // Code in a sentence. A block of code is inside "pre", which changes this look.
  code: ({ node: _, className, ...props }) => (
    <code
      {...props}
      className={cn("rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-foreground", className)}
    />
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-2xl border-2">
      <table className="min-w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-muted/60">{children}</thead>,
  tbody: ({ children }) => <tbody className="divide-y divide-border/70">{children}</tbody>,
  tr: ({ children }) => <tr className="align-top">{children}</tr>,
  th: ({ children }) => (
    <th className="border-b-2 px-4 py-3 text-left font-extrabold">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="px-4 py-3">{children}</td>,
  strong: ({ children }) => <strong className="font-extrabold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="text-muted-foreground">{children}</del>,
  input: ({ checked, ...props }) => {
    const inputProps = props as ComponentPropsWithoutRef<"input">

    if (inputProps.type !== "checkbox") {
      return <input {...inputProps} readOnly disabled />
    }

    return (
      <input
        {...inputProps}
        checked={checked}
        readOnly
        disabled
        className="mr-2 h-4 w-4 rounded border-border accent-primary"
      />
    )
  },
}

export function MessageMarkdown({ content }: MessageMarkdownProps) {
  return (
    <div className="min-w-0 break-words text-[15px] leading-7 [overflow-wrap:anywhere]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={markdownComponents}
        // The browser loads pictures by itself. Text from the web could use one to send parts of the chat to a stranger.
        disallowedElements={["img"]}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
