import React from 'react'
import { BookOpen, X } from 'lucide-react'

interface MarkdownPreviewPaneProps {
  fileName: string
  content: string
  onClose: () => void
}

function renderInlineMarkdown(text: string): React.ReactNode {
  const parts: React.ReactNode[] = []
  let remaining = text
  let key = 0

  while (remaining.length > 0) {
    const codeMatch = remaining.match(/`([^`]+)`/)
    const boldMatch = remaining.match(/\*\*([^*]+)\*\*/)
    const linkMatch = remaining.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/)

    const candidates = [
      codeMatch ? { type: 'code', idx: codeMatch.index!, match: codeMatch } : null,
      boldMatch ? { type: 'bold', idx: boldMatch.index!, match: boldMatch } : null,
      linkMatch ? { type: 'link', idx: linkMatch.index!, match: linkMatch } : null
    ]
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => a.idx - b.idx)

    if (candidates.length === 0) {
      parts.push(<React.Fragment key={key++}>{remaining}</React.Fragment>)
      break
    }

    const first = candidates[0]
    if (first.idx > 0) {
      parts.push(<React.Fragment key={key++}>{remaining.slice(0, first.idx)}</React.Fragment>)
    }

    if (first.type === 'code') {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-[#2d2d2d] text-[#ce9178] font-mono text-[12px]"
        >
          {first.match[1]}
        </code>
      )
    } else if (first.type === 'bold') {
      parts.push(
        <strong key={key++} className="font-semibold text-white">
          {first.match[1]}
        </strong>
      )
    } else if (first.type === 'link') {
      parts.push(
        <a
          key={key++}
          href={first.match[2]}
          target="_blank"
          rel="noreferrer"
          className="text-[#4daafc] hover:underline"
        >
          {first.match[1]}
        </a>
      )
    }

    remaining = remaining.slice(first.idx + first.match[0].length)
  }

  return parts
}

export const MarkdownPreviewPane: React.FC<MarkdownPreviewPaneProps> = ({
  fileName,
  content,
  onClose
}) => {
  const lines = content.split('\n')
  const blocks: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.trim().startsWith('```')) {
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      blocks.push(
        <pre
          key={`code-${i}`}
          className="p-3 rounded-[8px] bg-[#181818] border border-white/[0.08] font-mono text-[12px] text-[#cccccc] overflow-x-auto my-2.5"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      )
      i += 1
      continue
    }

    if (line.startsWith('# ')) {
      blocks.push(
        <h1 key={i} className="text-[22px] font-semibold text-white border-b border-white/[0.1] pb-1.5 mt-4 mb-2">
          {renderInlineMarkdown(line.slice(2))}
        </h1>
      )
    } else if (line.startsWith('## ')) {
      blocks.push(
        <h2 key={i} className="text-[17px] font-semibold text-[#e6e6e6] border-b border-white/[0.06] pb-1 mt-4 mb-2">
          {renderInlineMarkdown(line.slice(3))}
        </h2>
      )
    } else if (line.startsWith('### ')) {
      blocks.push(
        <h3 key={i} className="text-[14.5px] font-semibold text-[#d4d4d4] mt-3 mb-1.5">
          {renderInlineMarkdown(line.slice(4))}
        </h3>
      )
    } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      blocks.push(
        <li key={i} className="ml-5 list-disc text-[13px] text-[#cccccc] leading-relaxed my-0.5">
          {renderInlineMarkdown(line.trim().slice(2))}
        </li>
      )
    } else if (line.trim().startsWith('> ')) {
      blocks.push(
        <blockquote
          key={i}
          className="border-l-2 border-[#0078d4] pl-3 py-1 my-2 text-[13px] text-[#9d9d9d] bg-white/[0.03] rounded-r-[6px]"
        >
          {renderInlineMarkdown(line.trim().slice(2))}
        </blockquote>
      )
    } else if (line.trim() === '---' || line.trim() === '***') {
      blocks.push(<hr key={i} className="border-white/[0.1] my-4" />)
    } else if (line.trim().length > 0) {
      blocks.push(
        <p key={i} className="text-[13px] text-[#cccccc] leading-relaxed my-1.5">
          {renderInlineMarkdown(line)}
        </p>
      )
    }
    i += 1
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#1f1f1f]">
      <div className="h-[26px] px-3 border-b border-white/[0.08] bg-[#181818] flex items-center justify-between text-[11.5px] shrink-0 select-none">
        <div className="flex items-center space-x-1.5 text-[#cccccc]">
          <BookOpen className="w-3.5 h-3.5 text-[#3794ff]" />
          <span>Preview {fileName}</span>
        </div>
        <button
          onClick={onClose}
          className="p-0.5 rounded text-[#858585] hover:text-white hover:bg-white/[0.08]"
          title="Close Markdown Preview"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-4 select-text">
        <div className="max-w-3xl">{blocks}</div>
      </div>
    </div>
  )
}
