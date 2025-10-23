"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Calendar, Trash2, TrendingUp } from "lucide-react"
import type { Goal } from "@/lib/types"
import { cn } from "@/lib/utils"

interface GoalCardProps {
  goal: Goal
  onSubTaskToggle: (goalId: string, subTaskId: string) => void
  onDelete: (goalId: string) => void
}

export function GoalCard({ goal, onSubTaskToggle, onDelete }: GoalCardProps) {
  const difficultyColors = {
    easy: "bg-accent/20 text-accent border-accent/30",
    medium: "bg-primary/20 text-primary border-primary/30",
    hard: "bg-destructive/20 text-destructive border-destructive/30",
  }

  const isCompleted = goal.progress === 100

  return (
    <Card
      className={cn(
        "p-6 bg-card border-border shadow-lg hover:shadow-xl transition-all group",
        isCompleted && "border-accent",
      )}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-balance mb-2">{goal.title}</h3>
            {goal.description && <p className="text-sm text-muted-foreground line-clamp-2">{goal.description}</p>}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(goal.id)}
            className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20 hover:text-destructive flex-shrink-0"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className={difficultyColors[goal.difficulty]}>
            {goal.difficulty}
          </Badge>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{new Date(goal.targetDate).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-semibold flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-accent" />
              {Math.round(goal.progress)}%
            </span>
          </div>
          <Progress value={goal.progress} className="h-2" />
        </div>

        <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
          {goal.subTasks.map((subTask) => (
            <div
              key={subTask.id}
              className="flex items-start gap-2 p-2 rounded-lg hover:bg-secondary/50 transition-colors"
            >
              <Checkbox
                checked={subTask.completed}
                onCheckedChange={() => onSubTaskToggle(goal.id, subTask.id)}
                className="mt-0.5 data-[state=checked]:bg-accent data-[state=checked]:border-accent"
              />
              <span className={cn("text-sm flex-1", subTask.completed && "line-through text-muted-foreground")}>
                {subTask.title}
              </span>
            </div>
          ))}
        </div>

        {isCompleted && (
          <div className="pt-2 border-t border-border">
            <p className="text-sm text-accent font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              Goal completed! Quiz available
            </p>
          </div>
        )}
      </div>
    </Card>
  )
}
