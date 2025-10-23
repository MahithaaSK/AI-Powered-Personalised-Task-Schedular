export interface Task {
  id: string
  title: string
  description?: string
  scheduledTime: Date
  completed: boolean
  completedAt?: Date
  createdAt: Date
}

export interface Goal {
  id: string
  title: string
  description: string
  targetDate: Date
  difficulty: "easy" | "medium" | "hard"
  progress: number
  subTasks: SubTask[]
  createdAt: Date
}

export interface SubTask {
  id: string
  title: string
  completed: boolean
  day: number
}

export interface DailyRoutine {
  wakeTime: string
  sleepTime: string
  workStartTime: string
  workEndTime: string
}

export interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number
}
