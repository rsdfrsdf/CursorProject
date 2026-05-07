export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  reasoningContent?: string
  createdAt: string
}

export interface Conversation {
  id: string
  title: string
  thinkingEnabled: boolean
  createdAt: string
  updatedAt: string
}
