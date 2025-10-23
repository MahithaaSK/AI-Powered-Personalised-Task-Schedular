"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { checkScheduleConflicts } from "@/app/actions"
import type { Task } from "@/lib/types"

interface TaskEditorProps {
  task: Task | null
  onSave: (updated: Task) => void
  onDelete: (id: string) => void
  onClose: () => void
}

export function TaskEditor({ task, onSave, onDelete, onClose }: TaskEditorProps) {
  const [title, setTitle] = useState("")
  const [scheduledTime, setScheduledTime] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    if (task) {
      setTitle(task.title)
      // ISO input expects something like 2025-10-06T14:30
      const iso = new Date(task.scheduledTime).toISOString()
      setScheduledTime(iso.substring(0, 16))
    } else {
      setTitle("")
      setScheduledTime("")
    }
  }, [task])

  if (!task) return null

  const handleSave = () => {
    const updated: Task = {
      ...task,
      title: title.trim() || task.title,
      scheduledTime: new Date(scheduledTime),
    }

    ;(async () => {
      try {
        const conflict = await checkScheduleConflicts(
          updated.scheduledTime.toISOString(),
          // read tasks from localStorage via getTasks is unavailable here; caller provides tasks via save
          // so we'll call checkScheduleConflicts with all saved tasks via localStorage
          JSON.parse(localStorage.getItem("ai-scheduler-tasks") || "[]").map((t: any) => ({ ...t })),
          updated.id,
        )

        if (conflict.hasConflict) {
          toast({
            title: "Scheduling conflict",
            description: `This time conflicts with "${conflict.conflictingTaskTitle || 'another task'}". Please choose a different time.`,
          })
          return
        }
      } catch (err) {
        console.error("[v0] Conflict check failed:", err)
      }

      onSave(updated)
    })()
  }

  return (
    <Card className="p-6 bg-card border-border shadow-lg h-[500px]">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Edit Scheduled Task</h3>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} size="sm">
            Close
          </Button>
          <Button variant="destructive" onClick={() => onDelete(task.id)} size="sm">
            Delete
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <label className="block">
          <span className="text-sm text-muted-foreground">Title</span>
          <Input value={title} onChange={(e) => setTitle((e.target as HTMLInputElement).value)} />
        </label>

        <label className="block">
          <span className="text-sm text-muted-foreground">Scheduled time</span>
          <input
            type="datetime-local"
            className="w-full px-3 py-2 border rounded"
            value={scheduledTime}
            onChange={(e) => setScheduledTime((e.target as HTMLInputElement).value)}
          />
        </label>

        <div className="flex gap-2 mt-4">
          <Button onClick={handleSave}>Save</Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Card>
  )
}
