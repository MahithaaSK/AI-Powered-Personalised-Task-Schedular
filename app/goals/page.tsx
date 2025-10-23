"use client"

import { useState, useEffect } from "react"
import { GoalCreator } from "@/components/goal-creator"
import { GoalCard } from "@/components/goal-card"
import { QuizDialog } from "@/components/quiz-dialog"
import { Button } from "@/components/ui/button"
import { Plus, Target } from "lucide-react"
import type { Goal } from "@/lib/types"
import { getGoals, saveGoals } from "@/lib/data-store"

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [showCreator, setShowCreator] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)
  const [showQuiz, setShowQuiz] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  // Load goals from localStorage on mount
  useEffect(() => {
    const loadedGoals = getGoals()
    setGoals(loadedGoals)
    setIsLoaded(true)
  }, [])

  // Save goals whenever they change
  useEffect(() => {
    if (isLoaded) {
      saveGoals(goals)
    }
  }, [goals, isLoaded])

  const handleGoalCreated = (goal: Goal) => {
    setGoals((prev) => [...prev, goal])
    setShowCreator(false)
  }

  const handleSubTaskToggle = (goalId: string, subTaskId: string) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id === goalId) {
          const updatedSubTasks = goal.subTasks.map((st) =>
            st.id === subTaskId ? { ...st, completed: !st.completed } : st,
          )
          const completedCount = updatedSubTasks.filter((st) => st.completed).length
          const progress = (completedCount / updatedSubTasks.length) * 100

          // If goal just completed, show quiz
          if (progress === 100 && goal.progress < 100) {
            setSelectedGoal({ ...goal, subTasks: updatedSubTasks, progress })
            setShowQuiz(true)
          }

          return { ...goal, subTasks: updatedSubTasks, progress }
        }
        return goal
      }),
    )
  }

  const handleGoalDelete = (goalId: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId))
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-balance mb-2">Goals</h1>
          <p className="text-muted-foreground text-lg">
            Set ambitious goals and let AI break them down into daily tasks
          </p>
        </div>
        <Button onClick={() => setShowCreator(true)} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-2" />
          New Goal
        </Button>
      </div>

      {showCreator && <GoalCreator onGoalCreated={handleGoalCreated} onCancel={() => setShowCreator(false)} />}

      {goals.length === 0 && !showCreator ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Target className="h-20 w-20 text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No goals yet</h3>
          <p className="text-muted-foreground mb-6">Create your first goal and let AI help you achieve it</p>
          <Button onClick={() => setShowCreator(true)} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Goal
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onSubTaskToggle={handleSubTaskToggle} onDelete={handleGoalDelete} />
          ))}
        </div>
      )}

      {showQuiz && selectedGoal && <QuizDialog goal={selectedGoal} open={showQuiz} onOpenChange={setShowQuiz} />}
    </div>
  )
}
