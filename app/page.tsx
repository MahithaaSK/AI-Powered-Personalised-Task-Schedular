"use client"

import { useState, useEffect } from "react"
import { ChatInterface } from "@/components/chat-interface"
import { TaskSchedule } from "@/components/task-schedule"
import { TaskEditor } from "@/components/task-editor"
import { Card } from "@/components/ui/card"
import type { Task, DailyRoutine } from "@/lib/types"
import { getTasks, saveTasks, getRoutine } from "@/lib/data-store"

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [userRoutine, setUserRoutine] = useState<DailyRoutine>({
    wakeTime: "07:00",
    sleepTime: "23:00",
    workStartTime: "09:00",
    workEndTime: "17:00",
  })
  const [isLoaded, setIsLoaded] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  useEffect(() => {
    const loadedTasks = getTasks()
    const loadedRoutine = getRoutine()
    console.log("[v0] Loaded tasks from localStorage:", loadedTasks)
    setTasks(loadedTasks)
    setUserRoutine(loadedRoutine)
    setIsLoaded(true)
  }, [])

  // Save tasks whenever they change
  useEffect(() => {
    if (isLoaded) {
      console.log("[v0] Saving tasks to localStorage:", tasks)
      saveTasks(tasks)
    }
  }, [tasks, isLoaded])

  const handleTaskCreated = (task: Task) => {
    console.log("[v0] Task created:", task)
    console.log("[v0] Task scheduled time:", task.scheduledTime)
    console.log("[v0] Task scheduled time type:", typeof task.scheduledTime)
    // Ensure scheduledTime is a Date object
    const normalized: Task = { ...task, scheduledTime: new Date(task.scheduledTime) }
    setTasks((prev) => {
      const next = [...prev, normalized].sort((a, b) => a.scheduledTime.getTime() - b.scheduledTime.getTime())
      // Persist immediately to localStorage to avoid timing issues
      try {
        saveTasks(next)
      } catch (err) {
        console.error("[v0] saveTasks failed:", err)
      }
      return next
    })
  }

  const handleTaskToggle = (taskId: string) => {
    setTasks((prev) => {
      const next = prev.map((task) => {
        if (task.id !== taskId) return task
        const now = new Date()
        if (!task.completed) {
          // mark completed
          return { ...task, completed: true, completedAt: now }
        }
        // unmark completed
        const copy = { ...task, completed: false }
        delete copy.completedAt
        return copy
      })
      try {
        saveTasks(next)
      } catch (err) {
        console.error("[v0] saveTasks failed:", err)
      }
      return next
    })
  }

  const handleTaskDelete = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId))
    if (selectedTaskId === taskId) setSelectedTaskId(null)
  }

  const handleTaskSelect = (taskId: string) => {
    setSelectedTaskId(taskId)
  }

  const handleTaskSave = (updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)).sort((a, b) => a.scheduledTime.getTime() - b.scheduledTime.getTime()))
    setSelectedTaskId(null)
  }

  const handleEditorClose = () => setSelectedTaskId(null)

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-balance mb-2 bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
              Welcome to Your AI Scheduler
            </h1>
            <p className="text-muted-foreground text-lg">Use natural language to schedule tasks and manage your day effortlessly</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-muted-foreground">Tasks: <span className="font-medium">{tasks.length}</span></div>
            <button
              className="text-sm px-3 py-1 border rounded bg-secondary/50"
              onClick={() => {
                const loaded = getTasks()
                console.log("[v0] Manual reload tasks:", loaded)
                setTasks(loaded)
              }}
            >
              Reload tasks
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 bg-card border-border shadow-lg">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            AI Assistant
          </h2>
          <ChatInterface onTaskCreated={handleTaskCreated} existingTasks={tasks} userRoutine={userRoutine} />
        </Card>

        <Card className="p-6 bg-card border-border shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Today's Schedule</h2>
          <TaskSchedule
            tasks={tasks}
            onTaskToggle={handleTaskToggle}
            onTaskDelete={handleTaskDelete}
            onTaskSelect={handleTaskSelect}
          />
        </Card>

        <div>
          <TaskEditor
            task={tasks.find((t) => t.id === selectedTaskId) || null}
            onSave={handleTaskSave}
            onDelete={handleTaskDelete}
            onClose={handleEditorClose}
          />
        </div>
      </div>
    </div>
  )
}
