import type { Message } from '../types'
import MarkdownRenderer from './MarkdownRenderer'
import ThinkingBlock from './ThinkingBlock'
import { HiUser } from 'react-icons/hi'
import { HiSparkles } from 'react-icons/hi2'

interface ChatMessageProps {
  message: Message
  isStreaming?: boolean
}

export default function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex gap-3 px-4 py-6 ${isUser ? '' : 'bg-gray-50 dark:bg-gray-800/50'}`}>
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser
            ? 'bg-blue-600 text-white'
            : 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white'
        }`}
      >
        {isUser ? <HiUser className="w-4 h-4" /> : <HiSparkles className="w-4 h-4" />}
      </div>

      <div className="flex-1 min-w-0 overflow-hidden">
        <div className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-1">
          {isUser ? '你' : 'DeepSeek'}
        </div>

        {!isUser && message.reasoningContent !== undefined && (
          <ThinkingBlock
            content={message.reasoningContent || ''}
            isStreaming={isStreaming && !message.content}
          />
        )}

        <div className="prose prose-sm dark:prose-invert max-w-none break-words">
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : message.content ? (
            <MarkdownRenderer content={message.content} />
          ) : isStreaming && message.reasoningContent === undefined ? (
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.1s]"></span>
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
