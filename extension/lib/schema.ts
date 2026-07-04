export type Platform = 'chatgpt' | 'claude' | 'gemini' | 'unknown'

export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ConversationExport {
  version: '1'
  platform: Platform
  title: string | null
  created_at: string   // ISO 8601 — when the conversation started (best-effort)
  exported_at: string  // ISO 8601 — when this export was created
  messages: ConversationMessage[]
}

export function toMarkdown(conv: ConversationExport): string {
  const header = [
    `# ${conv.title ?? 'Untitled conversation'}`,
    `Platform: ${conv.platform}`,
    `Exported: ${new Date(conv.exported_at).toLocaleString()}`,
    '',
  ].join('\n')

  const body = conv.messages
    .map(m => `**${m.role === 'user' ? 'You' : 'Assistant'}:**\n${m.content}`)
    .join('\n\n---\n\n')

  return `${header}\n${body}`
}

export function toContinuationPrompt(conv: ConversationExport): string {
  return (
    `The following is a conversation exported from ${conv.platform}. ` +
    `Continue from where it left off.\n\n` +
    toMarkdown(conv)
  )
}
