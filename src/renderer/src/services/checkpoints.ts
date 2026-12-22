export interface FileSnapshot {
  filePath: string
  previousContent: string | null // null means file did not exist before edit
}

export interface AiCheckpoint {
  id: string
  label: string
  source: 'api-chat' | 'local-agent' | 'web-ai'
  timestamp: string
  files: FileSnapshot[]
}

const MAX_CHECKPOINTS = 20

export function createCheckpoint(
  label: string,
  source: AiCheckpoint['source'],
  files: FileSnapshot[]
): AiCheckpoint {
  return {
    id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    source,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    files
  }
}

export function appendCheckpoint(prev: AiCheckpoint[], next: AiCheckpoint): AiCheckpoint[] {
  return [next, ...prev].slice(0, MAX_CHECKPOINTS)
}
