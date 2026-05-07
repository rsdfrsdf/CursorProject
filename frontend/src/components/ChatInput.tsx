import { useState, useRef, useEffect } from 'react'
import { HiPaperAirplane, HiStop } from 'react-icons/hi2'
import { useChatStore } from '../store/chatStore'

export default function ChatInput() {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { isGenerating, thinkingEnabled, setThinkingEnabled, sendMessage, stopGeneration } =
    useChatStore()

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px'
    }
  }, [input])

  function handleSubmit() {
    const trimmed = input.trim()
    if (!trimmed || isGenerating) return
    sendMessage(trimmed)
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3">
      {/* Thinking mode toggle */}
      <div className="flex items-center gap-1 mb-2">
        <button
          onClick={() => setThinkingEnabled(false)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            !thinkingEnabled
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
              : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 border border-transparent'
          }`}
        >
          <span>💬</span>
          <span>对话</span>
        </button>
        <button
          onClick={() => setThinkingEnabled(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            thinkingEnabled
              ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700'
              : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 border border-transparent'
          }`}
        >
          <span>🧠</span>
          <span>深度思考</span>
        </button>
      </div>

      {/* Input area */}
      <div className="flex items-end gap-2">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息... (Shift+Enter 换行)"
            rows={1}
            className="w-full resize-none rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-4 py-3 pr-12 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
          />
        </div>

        {isGenerating ? (
          <button
            onClick={stopGeneration}
            className="flex-shrink-0 w-10 h-10 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
            title="停止生成"
          >
            <HiStop className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!input.trim()}
            className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:dark:bg-gray-700 text-white flex items-center justify-center transition-colors disabled:cursor-not-allowed"
            title="发送"
          >
            <HiPaperAirplane className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  )
}
