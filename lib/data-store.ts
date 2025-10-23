import type { Task, Goal, DailyRoutine } from "./types"

const STORAGE_KEYS = {
  TASKS: "ai-scheduler-tasks",
  GOALS: "ai-scheduler-goals",
  ROUTINE: "ai-scheduler-routine",
  SETTINGS: "ai-scheduler-settings",
} as const

// Task operations
export function getTasks(): Task[] {
  if (typeof window === "undefined") return []
  const stored = localStorage.getItem(STORAGE_KEYS.TASKS)
  if (!stored) return []
  const tasks = JSON.parse(stored)
  // Convert date strings back to Date objects
  return tasks.map((task: any) => ({
    ...task,
    scheduledTime: new Date(task.scheduledTime),
    createdAt: new Date(task.createdAt),
    completedAt: task.completedAt ? new Date(task.completedAt) : undefined,
  }))
}

export function saveTasks(tasks: Task[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks))
}

export function addTask(task: Task): void {
  const tasks = getTasks()
  tasks.push(task)
  saveTasks(tasks)
}

export function updateTask(taskId: string, updates: Partial<Task>): void {
  const tasks = getTasks()
  const index = tasks.findIndex((t) => t.id === taskId)
  if (index !== -1) {
    if (updates.completed && !tasks[index].completed) {
      updates.completedAt = new Date()
    }
    tasks[index] = { ...tasks[index], ...updates }
    saveTasks(tasks)
  }
}

export function deleteTask(taskId: string): void {
  const tasks = getTasks().filter((t) => t.id !== taskId)
  saveTasks(tasks)
}

// Goal operations
export function getGoals(): Goal[] {
  if (typeof window === "undefined") return []
  const stored = localStorage.getItem(STORAGE_KEYS.GOALS)
  if (!stored) return []
  const goals = JSON.parse(stored)
  // Convert date strings back to Date objects
  return goals.map((goal: any) => ({
    ...goal,
    targetDate: new Date(goal.targetDate),
    createdAt: new Date(goal.createdAt),
  }))
}

export function saveGoals(goals: Goal[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals))
}

export function addGoal(goal: Goal): void {
  const goals = getGoals()
  goals.push(goal)
  saveGoals(goals)
}

export function updateGoal(goalId: string, updates: Partial<Goal>): void {
  const goals = getGoals()
  const index = goals.findIndex((g) => g.id === goalId)
  if (index !== -1) {
    goals[index] = { ...goals[index], ...updates }
    saveGoals(goals)
  }
}

export function deleteGoal(goalId: string): void {
  const goals = getGoals().filter((g) => g.id !== goalId)
  saveGoals(goals)
}

// Routine operations
export function getRoutine(): DailyRoutine {
  if (typeof window === "undefined")
    return {
      wakeTime: "07:00",
      sleepTime: "23:00",
      workStartTime: "09:00",
      workEndTime: "17:00",
    }
  const stored = localStorage.getItem(STORAGE_KEYS.ROUTINE)
  if (!stored)
    return {
      wakeTime: "07:00",
      sleepTime: "23:00",
      workStartTime: "09:00",
      workEndTime: "17:00",
    }
  return JSON.parse(stored)
}

export function saveRoutine(routine: DailyRoutine): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEYS.ROUTINE, JSON.stringify(routine))
}

// Settings operations
export function getSettings() {
  if (typeof window === "undefined")
    return {
      taskReminders: true,
      goalMilestones: true,
      dailySummary: true,
      weeklyReport: false,
    }
  const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS)
  if (!stored)
    return {
      taskReminders: true,
      goalMilestones: true,
      dailySummary: true,
      weeklyReport: false,
    }
  return JSON.parse(stored)
}

export function saveSettings(settings: any): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
}

// Analytics helper functions
export function getTasksByDateRange(startDate: Date, endDate: Date): Task[] {
  const tasks = getTasks()
  return tasks.filter((task) => {
    const taskDate = task.completedAt || task.createdAt
    return taskDate >= startDate && taskDate <= endDate
  })
}

export function getCompletedTasksByDay(days = 7): { [key: string]: number } {
  const tasks = getTasks()
  const result: { [key: string]: number } = {}
  const today = new Date()

  for (let i = 0; i < days; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateKey = date.toISOString().split("T")[0]
    result[dateKey] = 0
  }

  tasks.forEach((task) => {
    if (task.completed && task.completedAt) {
      const dateKey = new Date(task.completedAt).toISOString().split("T")[0]
      if (result.hasOwnProperty(dateKey)) {
        result[dateKey]++
      }
    }
  })

  return result
}

export function getTasksByMonth(months = 6): { [key: string]: { total: number; completed: number } } {
  const tasks = getTasks()
  const result: { [key: string]: { total: number; completed: number } } = {}
  const today = new Date()

  for (let i = 0; i < months; i++) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
    const monthKey = date.toLocaleDateString("en-US", { month: "short" })
    result[monthKey] = { total: 0, completed: 0 }
  }

  tasks.forEach((task) => {
    const taskDate = task.completedAt || task.createdAt
    const monthKey = new Date(taskDate).toLocaleDateString("en-US", { month: "short" })
    if (result.hasOwnProperty(monthKey)) {
      result[monthKey].total++
      if (task.completed) {
        result[monthKey].completed++
      }
    }
  })

  return result
}
