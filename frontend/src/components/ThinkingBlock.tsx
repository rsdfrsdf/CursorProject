import MarkdownRenderer from './MarkdownRenderer'

interface ThinkingBlockProps {
  content: string
  isStreaming?: boolean
}

export default function ThinkingBlock({ content, isStreaming }: ThinkingBlockProps) {
  if (!content) return null

  return (
    <div className="mb-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 bg-purple-100 dark:bg-purple-900/40 border-b border-purple-200 dark:border-purple-800">
        <span className="text-sm">💭</span>
        <span className="text-sm font-medium text-purple-700 dark:text-purple-300">
          思考过程
        </span>
        {isStreaming && (
          <span className="ml-auto flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse"></span>
            <span className="text-xs text-purple-500">思考中...</span>
          </span>
        )}
      </div>
      <div className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 border-l-4 border-purple-300 dark:border-purple-700 ml-2">
        <MarkdownRenderer content={content} />
      </div>
    </div>
  )
}
