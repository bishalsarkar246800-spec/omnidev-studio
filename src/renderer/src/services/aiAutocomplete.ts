import type { Monaco } from '@monaco-editor/react'

let registeredDisposable: { dispose: () => void } | null = null
let enabledFlag = true
let activeLocalOllamaModel: string | null = null

export function setAiAutocompleteEnabled(enabled: boolean) {
  enabledFlag = enabled
}

export function setLocalAutocompleteModel(model: string | null) {
  activeLocalOllamaModel = model
}

/**
 * Smart local structural ghost-text predictor + optional Ollama/LLM inline completion hook.
 * Gives instant zero-latency Tab-to-Accept ghost suggestions in Monaco without requiring paid APIs.
 */
function computeInstantGhostSuggestion(linePrefix: string, languageId: string): string | null {
  const trimmed = linePrefix.trimStart()
  if (trimmed.length < 3) return null

  const isJsTs =
    languageId === 'typescript' ||
    languageId === 'javascript' ||
    languageId === 'typescriptreact' ||
    languageId === 'javascriptreact'

  if (isJsTs) {
    if (/^import\s+\{?\s*useState$/.test(trimmed)) return ", useEffect } from 'react'"
    if (/^import\s+React$/.test(trimmed)) return ", { useState, useEffect } from 'react'"
    if (/^export\s+default\s+function\s+\w+$/.test(trimmed)) return '() {\n  return (\n    <div>\n      \n    </div>\n  )\n}'
    if (/^export\s+const\s+\w+\s*=\s*\($/.test(trimmed)) return ') => {\n  \n}'
    if (/^const\s+\[\w+,\s*set\w+\]\s*=\s*useS$/.test(trimmed)) return 'tate()'
    if (/^useEff$/.test(trimmed)) return 'ect(() => {\n  \n}, [])'
    if (/^console\.l$/.test(trimmed)) return 'og()'
    if (/^async\s+function\s+\w+$/.test(trimmed)) return '() {\n  try {\n    \n  } catch (error) {\n    console.error(error)\n  }\n}'
    if (/^try\s*\{$/.test(trimmed)) return '\n  \n} catch (error) {\n  console.error(error)\n}'
    if (/^interface\s+\w+$/.test(trimmed)) return ' {\n  id: string\n}'
  }

  if (languageId === 'python') {
    if (/^def\s+\w+\($/.test(trimmed)) return 'self):\n    pass'
    if (/^if\s+__name__$/.test(trimmed)) return ' == "__main__":\n    main()'
    if (/^for\s+\w+\s+in\s+ran$/.test(trimmed)) return 'ge(len()):'
    if (/^import\s+num$/.test(trimmed)) return 'py as np'
    if (/^import\s+pan$/.test(trimmed)) return 'das as pd'
    if (/^with\s+open\($/.test(trimmed)) return '"file.txt", "r", encoding="utf-8") as f:\n    data = f.read()'
  }

  if (languageId === 'cpp' || languageId === 'c') {
    if (/^#include\s*<io$/.test(trimmed)) return 'stream>\nusing namespace std;\n\nint main() {\n    return 0;\n}'
    if (/^int\s+main\($/.test(trimmed)) return ') {\n    return 0;\n}'
  }

  if (languageId === 'html') {
    if (/^<!DOC$/.test(trimmed)) return 'TYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Document</title>\n</head>\n<body>\n  \n</body>\n</html>'
  }

  return null
}

export function registerAiInlineCompletions(monaco: Monaco) {
  if (registeredDisposable) return

  registeredDisposable = monaco.languages.registerInlineCompletionsProvider('*', {
    provideInlineCompletions: async (model, position) => {
      if (!enabledFlag) return { items: [] }

      const lineContent = model.getLineContent(position.lineNumber)
      const linePrefix = lineContent.slice(0, position.column - 1)
      const lineSuffix = lineContent.slice(position.column - 1)
      if (lineSuffix.trim().length > 0) return { items: [] }

      const languageId = model.getLanguageId()
      const instant = computeInstantGhostSuggestion(linePrefix, languageId)
      let suggestion = instant

      // If no instant structural match and a local Ollama model is active, query Ollama FIM
      if (!suggestion && activeLocalOllamaModel && linePrefix.trim().length >= 8 && window.electronAPI?.aiInlineComplete) {
        const startLine = Math.max(1, position.lineNumber - 15)
        const prefix = model.getValueInRange({
          startLineNumber: startLine,
          startColumn: 1,
          endLineNumber: position.lineNumber,
          endColumn: position.column
        })
        const res = await window.electronAPI.aiInlineComplete({
          model: activeLocalOllamaModel,
          prefix,
          suffix: lineSuffix,
          language: languageId
        })
        if (res?.completion?.trim()) {
          suggestion = res.completion
        }
      }

      if (!suggestion) return { items: [] }

      return {
        items: [
          {
            insertText: suggestion,
            range: new monaco.Range(
              position.lineNumber,
              position.column,
              position.lineNumber,
              position.column
            )
          }
        ]
      }
    },
    freeInlineCompletions: () => {}
  })
}
