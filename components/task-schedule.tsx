"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Clock, Trash2, Calendar } from "lucide-react"
import type { Task } from "@/lib/types"
import { cn } from "@/lib/utils"

interface TaskScheduleProps {
  tasks: Task[]
  onTaskToggle: (taskId: string) => void
  onTaskDelete: (taskId: string) => void
  onTaskSelect?: (taskId: string) => void
}

export function TaskSchedule({ tasks, onTaskToggle, onTaskDelete, onTaskSelect }: TaskScheduleProps) {
  const today = new Date()

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

  // normalize and sort tasks by scheduledTime
  const normalized = tasks
    .map((t) => ({ ...t, scheduledTime: new Date(t.scheduledTime) }))
    .sort((a, b) => a.scheduledTime.getTime() - b.scheduledTime.getTime())

  const todayTasks = normalized.filter((task) => isSameDay(task.scheduledTime, today))
  const upcomingTasks = normalized.filter((task) => task.scheduledTime > today && !isSameDay(task.scheduledTime, today))

  console.log("[v0] TaskSchedule - normalized:", normalized)
  console.log("[v0] TaskSchedule - todayTasks:", todayTasks)
  console.log("[v0] TaskSchedule - upcomingTasks:", upcomingTasks)

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[500px] text-center">
        <Calendar className="h-16 w-16 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground text-lg">No tasks scheduled yet</p>
        <p className="text-muted-foreground text-sm mt-2">Use the AI assistant to add your first task</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 h-[500px] overflow-y-auto pr-2">
      {todayTasks.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent" />
            Today
          </h3>
          <div className="space-y-2">
            {todayTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onTaskToggle}
                onDelete={onTaskDelete}
                onSelect={onTaskSelect}
              />
            ))}
          </div>
        </div>
      )}

      {upcomingTasks.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" />
            Upcoming
          </h3>
          <div className="space-y-2">
            {upcomingTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onTaskToggle}
                onDelete={onTaskDelete}
                onSelect={onTaskSelect}
              />
            ))}
          </div>
        </div>
      )}

      {/* Always show all tasks as a fallback so stored tasks are visible */}
      {normalized.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">All tasks</h3>
          <div className="space-y-2">
            {normalized.map((task) => (
              <TaskItem key={task.id} task={task} onToggle={onTaskToggle} onDelete={onTaskDelete} onSelect={onTaskSelect} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TaskItem({
  task,
  onToggle,
  onDelete,
  onSelect,
}: {
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onSelect?: (id: string) => void
}) {
  return (
    <Card
      className={cn(
        "p-4 bg-secondary/50 border-border hover:bg-secondary transition-colors group",
        task.completed && "opacity-60",
      )}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={task.completed}
          onCheckedChange={() => onToggle(task.id)}
          className="mt-1 data-[state=checked]:bg-accent data-[state=checked]:border-accent"
        />
        <div className="flex-1 min-w-0">
          <h4 className={cn("font-medium text-foreground", task.completed && "line-through")}>{task.title}</h4>
          {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{new Date(task.scheduledTime).toLocaleString()}</span>
          </div>
        </div>
        <div className="flex gap-1 items-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onSelect?.(task.id)}
            title="Edit"
            className="hover:bg-muted/20"
          >
            <Calendar className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(task.id)}
            className="hover:bg-destructive/20 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
