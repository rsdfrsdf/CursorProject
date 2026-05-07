import type { Conversation, Message } from '../types'

const BASE = '/api'

export async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetch(`${BASE}/conversations`)
  if (!res.ok) throw new Error('Failed to fetch conversations')
  const data = await res.json()
  return data.map((c: Record<string, string>) => ({
    id: c.id,
    title: c.title,
    thinkingEnabled: c.thinking_enabled,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }))
}

export async function createConversation(thinkingEnabled: boolean): Promise<Conversation> {
  const res = await fetch(`${BASE}/conversations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '新对话', thinking_enabled: thinkingEnabled }),
  })
  if (!res.ok) throw new Error('Failed to create conversation')
  const c = await res.json()
  return {
    id: c.id,
    title: c.title,
    thinkingEnabled: c.thinking_enabled,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }
}

export async function fetchConversationDetail(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
  const res = await fetch(`${BASE}/conversations/${id}`)
  if (!res.ok) throw new Error('Failed to fetch conversation')
  const data = await res.json()
  return {
    conversation: {
      id: data.id,
      title: data.title,
      thinkingEnabled: data.thinking_enabled,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    messages: data.messages.map((m: Record<string, string | null>) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      reasoningContent: m.reasoning_content || undefined,
      createdAt: m.created_at,
    })),
  }
}

export async function updateConversation(id: string, title: string): Promise<void> {
  const res = await fetch(`${BASE}/conversations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })
  if (!res.ok) throw new Error('Failed to update conversation')
}

export async function deleteConversationApi(id: string): Promise<void> {
  const res = await fetch(`${BASE}/conversations/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete conversation')
}

export interface ChatStreamCallbacks {
  onReasoning: (text: string) => void
  onContent: (text: string) => void
  onDone: (usage: Record<string, number> | null) => void
  onError: (message: string) => void
  onConversationId: (id: string) => void
}

export interface ChatSettings {
  temperature: number
  maxTokens: number
  systemPrompt: string
}

export function sendChatMessage(
  message: string,
  conversationId: string | null,
  thinkingEnabled: boolean,
  settings: ChatSettings,
  callbacks: ChatStreamCallbacks,
): AbortController {
  const controller = new AbortController()

  ;(async () => {
    try {
      const body: Record<string, unknown> = {
        message,
        conversation_id: conversationId,
        thinking_enabled: thinkingEnabled,
        reasoning_effort: 'high',
        temperature: settings.temperature,
        max_tokens: settings.maxTokens,
      }
      if (settings.systemPrompt) {
        body.system_prompt = settings.systemPrompt
      }

      const res = await fetch(`${BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!res.ok) {
        callbacks.onError(`HTTP ${res.status}: ${res.statusText}`)
        return
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const jsonStr = line.slice(6).trim()
          if (!jsonStr) continue

          try {
            const data = JSON.parse(jsonStr)
            switch (data.type) {
              case 'reasoning':
                callbacks.onReasoning(data.text)
                break
              case 'content':
                callbacks.onContent(data.text)
                break
              case 'done':
                callbacks.onDone(data.usage)
                break
              case 'error':
                callbacks.onError(data.message)
                break
              case 'conversation_id':
                callbacks.onConversationId(data.id)
                break
            }
          } catch {
            // skip malformed JSON
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        callbacks.onError((err as Error).message)
      }
    }
  })()

  return controller
}
