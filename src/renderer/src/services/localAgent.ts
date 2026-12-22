export interface LocalAgentAction {
  type: 'create_file' | 'create_folder' | 'run_command'
  path?: string
  content?: string
  command?: string
}

/**
 * Extracts autonomous coding actions from any Local LLM / API LLM response:
 * 1. Fenced multi-file code blocks: ```lang:path/to/file.ts ... ```
 * 2. Fenced shell commands marked with ```bash:run or ```sh:run
 * 3. Folder directives: mkdir <path> inside ```bash:run
 */
export function parseAutonomousActions(markdown: string): LocalAgentAction[] {
  const actions: LocalAgentAction[] = []

  // Match ```lang:target\n...\n```
  const blockRegex = /```([\w+-]*):([^\n`]+)\n([\s\S]*?)```/g
  let match: RegExpExecArray | null
  while ((match = blockRegex.exec(markdown)) !== null) {
    const lang = (match[1] || '').trim().toLowerCase()
    const target = (match[2] || '').trim()
    const body = match[3] || ''

    if (target === 'run' && (lang === 'bash' || lang === 'sh' || lang === 'zsh' || lang === 'shell')) {
      const cmd = body.trim()
      if (cmd) {
        actions.push({ type: 'run_command', command: cmd })
      }
    } else if (target === 'mkdir') {
      const dirs = body
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
      for (const dir of dirs) {
        actions.push({ type: 'create_folder', path: dir })
      }
    } else if (target && body.trim()) {
      actions.push({
        type: 'create_file',
        path: target,
        content: body
      })
    }
  }

  return actions
}

export const AUTONOMOUS_AGENT_SYSTEM_ADDON = `
When creating or modifying files autonomously, format each file as a fenced code block with its relative path after a colon:
\`\`\`typescript:src/example.ts
// full file content here
\`\`\`
To run a terminal verification command, use:
\`\`\`bash:run
npm run build
\`\`\`
`
