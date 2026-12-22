export interface SecretFinding {
  filePath: string
  line: number
  kind: string
  snippet: string
  severity: 'critical' | 'warning'
}

const SECRET_RULES: Array<{ kind: string; regex: RegExp; severity: 'critical' | 'warning' }> = [
  { kind: 'OpenAI / Anthropic API Key', regex: /\b(sk-[a-zA-Z0-9_-]{20,})\b/, severity: 'critical' },
  { kind: 'Google / Gemini API Key', regex: /\b(AIza[0-9A-Za-z_-]{30,})\b/, severity: 'critical' },
  { kind: 'GitHub Personal Access Token', regex: /\b(ghp_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,})\b/, severity: 'critical' },
  { kind: 'AWS Access Key ID', regex: /\b(AKIA[0-9A-Z]{16})\b/, severity: 'critical' },
  { kind: 'Private Key Block', regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, severity: 'critical' },
  { kind: 'Hardcoded Secret Assignment', regex: /(api_key|secret_key|password|access_token)\s*[:=]\s*['"][^'"]{10,}['"]/i, severity: 'warning' },
  { kind: 'Debug console.log', regex: /\bconsole\.log\(/, severity: 'warning' }
]

export function scanContentForSecrets(filePath: string, content: string): SecretFinding[] {
  const findings: SecretFinding[] = []
  const lines = content.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(line)) {
        findings.push({
          filePath,
          line: i + 1,
          kind: rule.kind,
          snippet: line.trim().slice(0, 72),
          severity: rule.severity
        })
        break
      }
    }
  }

  return findings
}
