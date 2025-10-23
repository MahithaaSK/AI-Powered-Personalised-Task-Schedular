"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, Sparkles, Clock } from "lucide-react"
import type { Task, DailyRoutine } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { chatWithAI, suggestOptimalTimeSlots } from "@/app/actions"

interface ChatInterfaceProps {
  onTaskCreated: (task: Task) => void
  existingTasks: Task[]
  userRoutine: DailyRoutine
}

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  suggestedSlots?: string[]
}

export function ChatInterface({ onTaskCreated, existingTasks, userRoutine }: ChatInterfaceProps) {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content:
        "Hi! I'm your AI scheduling assistant. I'll help you schedule tasks based on your daily routine. What would you like to work on today?",
      timestamp: new Date(),
    },
  ])
  const [isProcessing, setIsProcessing] = useState(false)
  const [conversationHistory, setConversationHistory] = useState<Array<{ role: string; content: string }>>([])
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isProcessing) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    const newHistory = [...conversationHistory, { role: "user", content: input }]
    setConversationHistory(newHistory)
    setInput("")
    setIsProcessing(true)

    try {
      const result = await chatWithAI(
        input,
        newHistory,
        userRoutine,
        existingTasks.map((t) => ({
          scheduledTime: t.scheduledTime.toISOString(),
          title: t.title,
        })),
      )

      if (!result.success) {
        throw new Error("AI chat failed")
      }

      const aiResponse = result.data

      if (aiResponse.action === "create_task") {
        // AI has enough info to create the task
        const scheduledTime = new Date(aiResponse.scheduledTime)

        const newTask: Task = {
          id: Date.now().toString(),
          title: aiResponse.title,
          scheduledTime,
          completed: false,
          createdAt: new Date(),
        }

        // Client-side conflict check before creating the task (30-minute buffer)
        const buffer = 30 * 60 * 1000
        const findConflict = (time: Date, tasksList: Task[]) => {
          for (const t of tasksList) {
            const taskTime = new Date(t.scheduledTime).getTime()
            if (Math.abs(time.getTime() - taskTime) < buffer) {
              return { hasConflict: true, conflictingTaskTitle: t.title, conflictingTaskId: t.id }
            }
          }
          return { hasConflict: false }
        }

        const conflict = findConflict(scheduledTime, existingTasks)
        if (conflict.hasConflict) {
          toast({
            title: "Scheduling conflict",
            description: `This time conflicts with "${conflict.conflictingTaskTitle || 'another task'}". Please choose a different time.`,
          })
        } else {
          onTaskCreated(newTask)
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: aiResponse.message,
            timestamp: new Date(),
          }
          setMessages((prev) => [...prev, assistantMessage])
          setConversationHistory((prev) => [...prev, { role: "assistant", content: aiResponse.message }])

          toast({
            title: "Task Created",
            description: `"${aiResponse.title}" scheduled successfully`,
          })
        }
        
      } else {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: aiResponse.message,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, assistantMessage])
        setConversationHistory((prev) => [...prev, { role: "assistant", content: aiResponse.message }])
      }
    } catch (error) {
      console.error("[v0] Chat error:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "I had trouble processing that. Could you tell me what task you'd like to schedule and when you'd prefer to do it?",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSuggestTimes = async () => {
    setIsProcessing(true)
    try {
      const result = await suggestOptimalTimeSlots(
        userRoutine,
        existingTasks.map((t) => ({ scheduledTime: t.scheduledTime.toISOString() })),
        "any",
      )

      if (result.success && result.data.length > 0) {
        const slots = result.data.map((slot: string) => new Date(slot).toLocaleTimeString())
        const assistantMessage: Message = {
          id: Date.now().toString(),
          role: "assistant",
          content: `Based on your routine and schedule, here are some available time slots: ${slots.join(", ")}. What would you like to schedule?`,
          timestamp: new Date(),
          suggestedSlots: result.data,
        }
        setMessages((prev) => [...prev, assistantMessage])
      }
    } catch (error) {
      console.error("[v0] Time suggestion error:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="flex flex-col h-[500px]">
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
        {messages.map((message) => (
          <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            {message.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-lg px-4 py-3 ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              }`}
            >
              <p className="text-sm leading-relaxed">{message.content}</p>
              <span className="text-xs opacity-60 mt-1 block">{message.timestamp.toLocaleTimeString()}</span>
            </div>
          </div>
        ))}
        {isProcessing && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary animate-pulse" />
            </div>
            <div className="bg-secondary text-secondary-foreground rounded-lg px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mb-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSuggestTimes}
          disabled={isProcessing}
          className="text-xs border-border hover:bg-secondary bg-transparent"
        >
          <Clock className="h-3 w-3 mr-1" />
          Suggest Available Times
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell me what you need to do..."
          className="flex-1 bg-secondary border-border"
          disabled={isProcessing}
        />
        <Button type="submit" disabled={isProcessing || !input.trim()} className="bg-primary hover:bg-primary/90">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  )
}
