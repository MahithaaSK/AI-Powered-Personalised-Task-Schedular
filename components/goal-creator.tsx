"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sparkles, X } from "lucide-react"
import { generateGoalSubTasks } from "@/app/actions"
import type { Goal } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

interface GoalCreatorProps {
  onGoalCreated: (goal: Goal) => void
  onCancel: () => void
}

export function GoalCreator({ onGoalCreated, onCancel }: GoalCreatorProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium")
  const [targetDate, setTargetDate] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !targetDate) return

    setIsGenerating(true)

    try {
      const result = await generateGoalSubTasks(title, difficulty)

      if (!result.success) {
        throw new Error("Failed to generate sub-tasks")
      }

      const subTaskTitles = result.data
      const subTasks = subTaskTitles.map((title, index) => ({
        id: `${Date.now()}-${index}`,
        title,
        completed: false,
        day: index + 1,
      }))

      const newGoal: Goal = {
        id: Date.now().toString(),
        title,
        description,
        targetDate: new Date(targetDate),
        difficulty,
        progress: 0,
        subTasks,
        createdAt: new Date(),
      }

      onGoalCreated(newGoal)

      toast({
        title: "Goal Created",
        description: `AI generated ${subTasks.length} daily tasks for your goal`,
      })
    } catch (error) {
      console.error("[v0] Goal creation error:", error)
      toast({
        title: "Error",
        description: "Failed to create goal. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Card className="p-6 bg-card border-border shadow-lg relative">
      <Button variant="ghost" size="icon" onClick={onCancel} className="absolute top-4 right-4 hover:bg-secondary">
        <X className="h-4 w-4" />
      </Button>

      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="h-5 w-5 text-accent" />
        <h3 className="text-xl font-semibold">Create New Goal</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Goal Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Learn React in 30 days"
            className="bg-secondary border-border"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What do you want to achieve?"
            className="bg-secondary border-border min-h-[100px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="difficulty">Difficulty</Label>
            <Select value={difficulty} onValueChange={(value: any) => setDifficulty(value)}>
              <SelectTrigger className="bg-secondary border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy (5 days)</SelectItem>
                <SelectItem value="medium">Medium (7 days)</SelectItem>
                <SelectItem value="hard">Hard (10 days)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetDate">Target Date</Label>
            <Input
              id="targetDate"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="bg-secondary border-border"
              required
            />
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <Button
            type="submit"
            disabled={isGenerating}
            className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {isGenerating ? (
              <>
                <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                Generating Tasks...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Create Goal
              </>
            )}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isGenerating}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  )
}
