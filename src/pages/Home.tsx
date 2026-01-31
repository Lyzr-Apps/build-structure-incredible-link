import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Send, Copy, Trash2, Bot, User, Loader2, Sparkles } from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { toast } from 'sonner'

// Agent ID from workflow.json
const AGENT_ID = "697d90b3066158e77fde5222"

// TypeScript interfaces based on test_responses/research_assistant_agent_response.json
interface AgentResult {
  answer: string
  sources: string[]
  confidence: number
  related_topics: string[]
}

interface AgentResponse extends NormalizedAgentResponse {
  result: AgentResult
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: string
  response?: AgentResult
}

// Suggested starter questions
const SUGGESTED_QUESTIONS = [
  "What is DigitalScientist?",
  "How does the multi-agent system work?",
  "What is Emerald Cloud Lab integration?",
  "What are the autonomous experimentation capabilities?"
]

// Header Component
function Header({ onClearChat }: { onClearChat: () => void }) {
  return (
    <div className="bg-gradient-to-r from-[#1E3A5F] to-[#2563EB] text-white p-4 shadow-lg">
      <div className="max-w-[800px] mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2 rounded-lg">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">DigitalScientist Assistant</h1>
            <p className="text-xs text-white/80">AI-Powered Drug Discovery Research</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearChat}
          className="text-white hover:bg-white/10"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Clear Chat
        </Button>
      </div>
    </div>
  )
}

// Welcome Message Component
function WelcomeMessage({ onQuestionClick }: { onQuestionClick: (question: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="bg-gradient-to-br from-[#1E3A5F] to-[#2563EB] p-4 rounded-full mb-6">
        <Bot className="w-12 h-12 text-white" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome to DigitalScientist</h2>
      <p className="text-gray-600 mb-8 text-center max-w-md">
        Ask me anything about the DigitalScientist platform, AI architecture, autonomous experimentation, and cloud lab integrations.
      </p>
      <div className="flex flex-col gap-2 w-full max-w-md">
        <p className="text-sm font-medium text-gray-700 mb-2">Suggested questions:</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((question, index) => (
            <button
              key={index}
              onClick={() => onQuestionClick(question)}
              className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm text-gray-700 hover:bg-gray-50 hover:border-[#2563EB] hover:text-[#2563EB] transition-all shadow-sm"
            >
              {question}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// User Message Component
function UserMessage({ content, timestamp }: { content: string; timestamp: string }) {
  return (
    <div className="flex justify-end mb-4">
      <div className="flex items-start gap-2 max-w-[70%]">
        <div className="flex flex-col items-end">
          <div className="bg-[#2563EB] text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
            <p className="text-sm leading-relaxed">{content}</p>
          </div>
          <span className="text-xs text-gray-400 mt-1">{timestamp}</span>
        </div>
        <div className="bg-[#2563EB] p-2 rounded-full flex-shrink-0">
          <User className="w-4 h-4 text-white" />
        </div>
      </div>
    </div>
  )
}

// Agent Message Component
function AgentMessage({
  content,
  timestamp,
  response
}: {
  content: string
  timestamp: string
  response?: AgentResult
}) {
  const handleCopy = () => {
    navigator.clipboard.writeText(response?.answer || content)
    toast.success('Response copied to clipboard')
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="flex items-start gap-2 max-w-[80%]">
        <div className="bg-gradient-to-br from-[#1E3A5F] to-[#2563EB] p-2 rounded-full flex-shrink-0">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <div className="flex flex-col">
          <div className="bg-[#F3F4F6] text-gray-800 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {response?.answer || content}
            </p>

            {response && (
              <div className="mt-4 space-y-3">
                {/* Confidence Score */}
                {response.confidence !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-600">Confidence:</span>
                    <Badge variant="secondary" className="text-xs">
                      {(response.confidence * 100).toFixed(0)}%
                    </Badge>
                  </div>
                )}

                {/* Sources */}
                {response.sources && response.sources.length > 0 && (
                  <div>
                    <Separator className="my-2" />
                    <p className="text-xs font-medium text-gray-600 mb-2">Sources:</p>
                    <div className="flex flex-wrap gap-1">
                      {response.sources.map((source, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {source}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Topics */}
                {response.related_topics && response.related_topics.length > 0 && (
                  <div>
                    <Separator className="my-2" />
                    <p className="text-xs font-medium text-gray-600 mb-2">Related topics:</p>
                    <div className="flex flex-wrap gap-1">
                      {response.related_topics.map((topic, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs bg-[#1E3A5F]/10 text-[#1E3A5F]">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-gray-400">{timestamp}</span>
            <button
              onClick={handleCopy}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              title="Copy response"
            >
              <Copy className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Loading Indicator Component
function LoadingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <div className="flex items-start gap-2">
        <div className="bg-gradient-to-br from-[#1E3A5F] to-[#2563EB] p-2 rounded-full">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <div className="bg-[#F3F4F6] rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Main Home Component
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages, loading])

  const formatTimestamp = () => {
    const now = new Date()
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || input.trim()
    if (!textToSend || loading) return

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: formatTimestamp()
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')

    // Call agent
    setLoading(true)
    try {
      const result = await callAIAgent(textToSend, AGENT_ID, {
        user_id: 'user123',
        session_id: `session-${Date.now()}`
      })

      if (result.success && result.response.status === 'success') {
        const agentResponse = result.response as AgentResponse
        const agentMessage: Message = {
          id: `agent-${Date.now()}`,
          role: 'agent',
          content: agentResponse.result.answer,
          timestamp: formatTimestamp(),
          response: agentResponse.result
        }
        setMessages(prev => [...prev, agentMessage])
      } else {
        // Error handling
        const errorMessage: Message = {
          id: `agent-${Date.now()}`,
          role: 'agent',
          content: result.error || result.response.message || 'Sorry, I encountered an error. Please try again.',
          timestamp: formatTimestamp()
        }
        setMessages(prev => [...prev, errorMessage])
        toast.error('Failed to get response from agent')
      }
    } catch (error) {
      const errorMessage: Message = {
        id: `agent-${Date.now()}`,
        role: 'agent',
        content: 'Sorry, I encountered a network error. Please try again.',
        timestamp: formatTimestamp()
      }
      setMessages(prev => [...prev, errorMessage])
      toast.error('Network error occurred')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleQuestionClick = (question: string) => {
    handleSendMessage(question)
  }

  const handleClearChat = () => {
    setMessages([])
    setInput('')
    toast.success('Chat cleared')
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      <Header onClearChat={handleClearChat} />

      <div className="flex-1 overflow-hidden">
        <div className="max-w-[800px] mx-auto h-full flex flex-col">
          <ScrollArea ref={scrollAreaRef} className="flex-1 px-4">
            <div className="py-4">
              {messages.length === 0 ? (
                <WelcomeMessage onQuestionClick={handleQuestionClick} />
              ) : (
                <>
                  {messages.map((message) => (
                    message.role === 'user' ? (
                      <UserMessage
                        key={message.id}
                        content={message.content}
                        timestamp={message.timestamp}
                      />
                    ) : (
                      <AgentMessage
                        key={message.id}
                        content={message.content}
                        timestamp={message.timestamp}
                        response={message.response}
                      />
                    )
                  ))}
                  {loading && <LoadingIndicator />}
                </>
              )}
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t bg-white p-4">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                type="text"
                placeholder="Ask about DigitalScientist..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                className="flex-1 focus-visible:ring-[#2563EB]"
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!input.trim() || loading}
                className="bg-[#2563EB] hover:bg-[#1E3A5F] text-white"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
