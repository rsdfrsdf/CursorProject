import { useEffect, useRef, useState } from 'react'
import { HiBars3, HiMoon, HiSun, HiCog6Tooth } from 'react-icons/hi2'
import { useChatStore } from '../store/chatStore'
import ConversationList from '../components/ConversationList'
import ChatMessage from '../components/ChatMessage'
import ChatInput from '../components/ChatInput'
import WelcomeScreen from '../components/WelcomeScreen'
import SettingsPanel from '../components/SettingsPanel'

export default function ChatPage() {
  const { messages, isGenerating, sidebarOpen, darkMode, toggleSidebar, toggleDarkMode } =
    useChatStore()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // Initialize dark mode on mount
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleScroll() {
    const el = scrollContainerRef.current
    if (!el) return
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100
    setShowScrollBtn(!isNearBottom)
  }

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="h-screen flex overflow-hidden bg-white dark:bg-gray-900">
      {/* Sidebar - desktop */}
      <div
        className={`hidden md:block ${
          sidebarOpen ? 'w-64' : 'w-0'
        } flex-shrink-0 transition-all duration-300 overflow-hidden`}
      >
        <div className="w-64 h-full">
          <ConversationList />
        </div>
      </div>

      {/* Sidebar - mobile overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/50" onClick={toggleSidebar} />
          <div className="absolute left-0 top-0 h-full w-64">
            <ConversationList />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
            title="切换侧边栏"
          >
            <HiBars3 className="w-5 h-5" />
          </button>
          <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex-1">
            DeepSeek Chat
          </h2>
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
            title="切换深色模式"
          >
            {darkMode ? <HiSun className="w-5 h-5" /> : <HiMoon className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
            title="设置"
          >
            <HiCog6Tooth className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto"
        >
          {messages.length === 0 ? (
            <WelcomeScreen />
          ) : (
            <div className="max-w-3xl mx-auto">
              {messages.map((msg, idx) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isStreaming={isGenerating && idx === messages.length - 1}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Scroll to bottom button */}
        {showScrollBtn && messages.length > 0 && (
          <div className="flex justify-center -mt-12 relative z-10">
            <button
              onClick={scrollToBottom}
              className="px-3 py-1.5 rounded-full bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-800 text-xs shadow-lg hover:opacity-90 transition-opacity"
            >
              ↓ 回到底部
            </button>
          </div>
        )}

        {/* Input */}
        <div className="max-w-3xl mx-auto w-full">
          <ChatInput />
        </div>
      </div>

      {/* Settings panel */}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
