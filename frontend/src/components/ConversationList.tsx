import { useState, useEffect } from 'react'
import { HiPlus, HiTrash, HiPencil, HiCheck, HiXMark } from 'react-icons/hi2'
import { useChatStore } from '../store/chatStore'

export default function ConversationList() {
  const {
    conversations,
    currentConversationId,
    createConversation,
    selectConversation,
    deleteConversation,
    renameConversation,
    loadConversations,
  } = useChatStore()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  function startRename(id: string, currentTitle: string) {
    setEditingId(id)
    setEditTitle(currentTitle)
  }

  function confirmRename(id: string) {
    if (editTitle.trim()) {
      renameConversation(id, editTitle.trim())
    }
    setEditingId(null)
  }

  function cancelRename() {
    setEditingId(null)
  }

  return (
    <div className="h-full flex flex-col bg-gray-900 text-gray-100">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <button
          onClick={createConversation}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-600 hover:bg-gray-800 transition-colors text-sm font-medium"
        >
          <HiPlus className="w-4 h-4" />
          新建对话
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto py-2">
        {conversations.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-500 text-sm">
            暂无对话记录
          </div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={`group relative mx-2 mb-1 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                currentConversationId === conv.id
                  ? 'bg-gray-700'
                  : 'hover:bg-gray-800'
              }`}
            >
              {editingId === conv.id ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') confirmRename(conv.id)
                      if (e.key === 'Escape') cancelRename()
                    }}
                    autoFocus
                    className="flex-1 bg-gray-600 text-white text-sm px-2 py-1 rounded outline-none"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <button
                    onClick={(e) => { e.stopPropagation(); confirmRename(conv.id) }}
                    className="p-1 text-green-400 hover:text-green-300"
                  >
                    <HiCheck className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); cancelRename() }}
                    className="p-1 text-red-400 hover:text-red-300"
                  >
                    <HiXMark className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-xs">
                      {conv.thinkingEnabled ? '🧠' : '💬'}
                    </span>
                    <span className="text-sm truncate flex-1">{conv.title}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 ml-6">
                    {new Date(conv.updatedAt).toLocaleDateString('zh-CN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>

                  {/* Action buttons */}
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-0.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); startRename(conv.id, conv.title) }}
                      className="p-1.5 rounded hover:bg-gray-600 text-gray-400 hover:text-gray-200"
                      title="重命名"
                    >
                      <HiPencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id) }}
                      className="p-1.5 rounded hover:bg-gray-600 text-gray-400 hover:text-red-400"
                      title="删除"
                    >
                      <HiTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700 text-xs text-gray-500 text-center">
        DeepSeek Chat Clone
      </div>
    </div>
  )
}
