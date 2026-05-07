import { useChatStore } from '../store/chatStore'

const suggestions = [
  { text: '帮我写一个 Python 快速排序算法', icon: '💻' },
  { text: '解释量子计算的基本原理', icon: '🔬' },
  { text: '用 React 实现一个 Todo List', icon: '📝' },
  { text: '分析这段代码的时间复杂度', icon: '📊' },
]

export default function WelcomeScreen() {
  const { sendMessage, thinkingEnabled } = useChatStore()

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center mb-6">
        <span className="text-3xl">✨</span>
      </div>

      <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">
        DeepSeek Chat
      </h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8 text-center">
        当前模式：{thinkingEnabled ? '🧠 深度思考' : '💬 对话'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
        {suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => sendMessage(s.text)}
            className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left"
          >
            <span className="text-xl">{s.icon}</span>
            <span className="text-sm text-gray-700 dark:text-gray-300">{s.text}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
