import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Conversation, Message } from '../types'
import {
  fetchConversations,
  fetchConversationDetail,
  createConversation as createConvApi,
  updateConversation as updateConvApi,
  deleteConversationApi,
  sendChatMessage,
} from '../services/api'

export interface Settings {
  temperature: number
  maxTokens: number
  systemPrompt: string
}

interface ChatState {
  conversations: Conversation[]
  currentConversationId: string | null
  messages: Message[]
  isGenerating: boolean
  thinkingEnabled: boolean
  sidebarOpen: boolean
  darkMode: boolean
  settings: Settings
  abortController: AbortController | null

  setThinkingEnabled: (enabled: boolean) => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  toggleDarkMode: () => void
  updateSettings: (settings: Settings) => void
  loadConversations: () => Promise<void>
  createConversation: () => Promise<void>
  selectConversation: (id: string) => Promise<void>
  deleteConversation: (id: string) => Promise<void>
  renameConversation: (id: string, title: string) => Promise<void>
  sendMessage: (content: string) => void
  stopGeneration: () => void
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      conversations: [],
      currentConversationId: null,
      messages: [],
      isGenerating: false,
      thinkingEnabled: true,
      sidebarOpen: true,
      darkMode: false,
      settings: {
        temperature: 1.0,
        maxTokens: 4096,
        systemPrompt: '',
      },
      abortController: null,

      setThinkingEnabled: (enabled) => set({ thinkingEnabled: enabled }),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      toggleDarkMode: () => {
        const newMode = !get().darkMode
        if (newMode) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
        set({ darkMode: newMode })
      },

      updateSettings: (settings) => set({ settings }),

      loadConversations: async () => {
        try {
          const conversations = await fetchConversations()
          set({ conversations })
        } catch (e) {
          console.error('Failed to load conversations:', e)
        }
      },

      createConversation: async () => {
        try {
          const { thinkingEnabled } = get()
          const conv = await createConvApi(thinkingEnabled)
          set((s) => ({
            conversations: [conv, ...s.conversations],
            currentConversationId: conv.id,
            messages: [],
          }))
        } catch (e) {
          console.error('Failed to create conversation:', e)
        }
      },

      selectConversation: async (id) => {
        set({ currentConversationId: id, messages: [] })
        try {
          const { messages } = await fetchConversationDetail(id)
          set({ messages })
        } catch (e) {
          console.error('Failed to load conversation:', e)
        }
      },

      deleteConversation: async (id) => {
        try {
          await deleteConversationApi(id)
          const { conversations, currentConversationId } = get()
          const filtered = conversations.filter((c) => c.id !== id)
          set({
            conversations: filtered,
            currentConversationId: currentConversationId === id ? null : currentConversationId,
            messages: currentConversationId === id ? [] : get().messages,
          })
        } catch (e) {
          console.error('Failed to delete conversation:', e)
        }
      },

      renameConversation: async (id, title) => {
        try {
          await updateConvApi(id, title)
          set((s) => ({
            conversations: s.conversations.map((c) => (c.id === id ? { ...c, title } : c)),
          }))
        } catch (e) {
          console.error('Failed to rename conversation:', e)
        }
      },

      sendMessage: (content) => {
        const { currentConversationId, thinkingEnabled, settings } = get()

        const userMsg: Message = {
          id: generateId(),
          role: 'user',
          content,
          createdAt: new Date().toISOString(),
        }

        const assistantMsg: Message = {
          id: generateId(),
          role: 'assistant',
          content: '',
          reasoningContent: thinkingEnabled ? '' : undefined,
          createdAt: new Date().toISOString(),
        }

        set((s) => ({
          messages: [...s.messages, userMsg, assistantMsg],
          isGenerating: true,
        }))

        const assistantMsgId = assistantMsg.id

        const controller = sendChatMessage(
          content,
          currentConversationId,
          thinkingEnabled,
          settings,
          {
            onReasoning: (text) => {
              set((s) => ({
                messages: s.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, reasoningContent: (m.reasoningContent || '') + text }
                    : m
                ),
              }))
            },
            onContent: (text) => {
              set((s) => ({
                messages: s.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: m.content + text } : m
                ),
              }))
            },
            onDone: () => {
              set({ isGenerating: false, abortController: null })
              get().loadConversations()
            },
            onError: (message) => {
              console.error('Chat error:', message)
              set((s) => ({
                isGenerating: false,
                abortController: null,
                messages: s.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: m.content || `⚠️ 错误: ${message}` }
                    : m
                ),
              }))
            },
            onConversationId: (id) => {
              set((s) => ({
                currentConversationId: id,
                conversations: s.conversations.some((c) => c.id === id)
                  ? s.conversations
                  : [
                      {
                        id,
                        title: content.slice(0, 20),
                        thinkingEnabled,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      },
                      ...s.conversations,
                    ],
              }))
            },
          }
        )

        set({ abortController: controller })
      },

      stopGeneration: () => {
        const { abortController } = get()
        if (abortController) {
          abortController.abort()
        }
        set({ isGenerating: false, abortController: null })
      },
    }),
    {
      name: 'chat-settings',
      partialize: (state) => ({
        darkMode: state.darkMode,
        settings: state.settings,
        thinkingEnabled: state.thinkingEnabled,
      }),
    }
  )
)
