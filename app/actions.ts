"use server"

// WARNING: For development only. Do NOT commit real API keys to source control.
// If you prefer to keep the key in this file during local development, set
// GEMINI_API_KEY_FALLBACK to your API key below. Remove the key before
// committing or deploying to production. Prefer using `.env.local` or
// your deployment provider's environment variables instead.
// Example: const GEMINI_API_KEY_FALLBACK = "sk-...your_key_here...";
// DEVELOPMENT ONLY: The user requested placing their API key directly here.
// WARNING: This is insecure. Remove the key before committing or deploying.
const GEMINI_API_KEY_FALLBACK: string | undefined = "AIzaSyApePtMbMz-tZ6NDO_9qzqbzQ2h5lSefu8"

interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>
    }
  }>
}

async function callGeminiAPI(prompt: string, systemInstruction: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY || GEMINI_API_KEY_FALLBACK

  if (!apiKey) {
    console.log(
      "[v0] No GEMINI_API_KEY found. To enable Gemini set GEMINI_API_KEY in .env.local or your deployment environment. Using fallback NLP."
    )
    return null
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          systemInstruction: { parts: [{ text: systemInstruction }] },
          generationConfig: {
            temperature: 0.7,
            topP: 0.9,
            maxOutputTokens: 1024,
          },
        }),
      },
    )

    if (!response.ok) {
      console.error("[v0] Gemini API error:", response.status)
      return null
    }

    const data: GeminiResponse = await response.json()
    return data.candidates?.[0]?.content?.parts?.[0]?.text || null
  } catch (error) {
    console.error("[v0] Gemini API call failed:", error)
    return null
  }
}

export async function chatWithAI(
  userMessage: string,
  conversationHistory: Array<{ role: string; content: string }>,
  userRoutine: { wakeTime: string; sleepTime: string; workStartTime: string; workEndTime: string },
  existingTasks: Array<{ scheduledTime: string; title: string }>,
) {
  try {
    const message = userMessage.toLowerCase().trim()

    const tasksContext =
      existingTasks.length > 0
        ? `\n\nExisting tasks:\n${existingTasks.map((t) => `- ${new Date(t.scheduledTime).toLocaleString()}: ${t.title}`).join("\n")}`
        : ""

    const routineContext = `\n\nUser's daily routine:\n- Wake time: ${userRoutine.wakeTime}\n- Sleep time: ${userRoutine.sleepTime}\n- Work hours: ${userRoutine.workStartTime} - ${userRoutine.workEndTime}`

    const conversationContext =
      conversationHistory.length > 0
        ? `\n\nConversation history:\n${conversationHistory
            .slice(-3)
            .map((m) => `${m.role}: ${m.content}`)
            .join("\n")}`
        : ""

    const systemInstruction = `You are Aura, an AI-powered Personal Task Scheduler.

### Responsibilities:
1. Extract task details from user messages:
   - Task name/description
   - Time/date information
   - Duration if mentioned

2. NEVER ask clarifying questions. Make reasonable assumptions based on:
   - User's daily routine (wake/sleep times, work hours)
   - Existing scheduled tasks (avoid conflicts)
   - Context from conversation history

3. When you identify a task to schedule, respond in this EXACT JSON format:
{
  "action": "create_task",
  "title": "task title here",
  "scheduledTime": "ISO date string",
  "message": "friendly confirmation message"
}

4. If the message is just a greeting or general question (not a task), respond with:
{
  "action": "continue",
  "message": "your friendly response"
}

### Rules:
- Always schedule tasks within wake/sleep hours
- Avoid conflicts with existing tasks (30min buffer)
- Prefer work hours for work-related tasks
- Keep responses short and friendly
- Make smart assumptions - don't ask questions`

    const prompt = `${conversationContext}${routineContext}${tasksContext}

User message: "${userMessage}"

Analyze the message and respond with appropriate JSON.`

    const geminiResponse = await callGeminiAPI(prompt, systemInstruction)

    if (geminiResponse) {
      try {
        const jsonMatch = geminiResponse.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])

          if (parsed.action === "create_task") {
            return {
              success: true,
              data: {
                action: "create_task",
                title: parsed.title,
                scheduledTime: parsed.scheduledTime,
                message: parsed.message,
              },
            }
          } else {
            return {
              success: true,
              data: {
                action: "continue",
                message: parsed.message,
              },
            }
          }
        }
      } catch (parseError) {
        console.log("[v0] Failed to parse Gemini response, using fallback")
      }
    }

    const taskInfo = extractTaskInfo(message)

    if (taskInfo.hasTitle && taskInfo.hasTime) {
      const scheduledTime = calculateOptimalTime(taskInfo, userRoutine, existingTasks)

      return {
        success: true,
        data: {
          action: "create_task",
          title: taskInfo.title,
          scheduledTime: scheduledTime.toISOString(),
          message: `I've scheduled "${taskInfo.title}" for ${scheduledTime.toLocaleString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}. This fits well within your routine.`,
        },
      }
    }

    if (taskInfo.hasTitle && !taskInfo.hasTime) {
      const scheduledTime = calculateOptimalTime(
        { ...taskInfo, hasTime: true, timeType: "default" },
        userRoutine,
        existingTasks,
      )

      return {
        success: true,
        data: {
          action: "create_task",
          title: taskInfo.title,
          scheduledTime: scheduledTime.toISOString(),
          message: `I've scheduled "${taskInfo.title}" for ${scheduledTime.toLocaleString("en-US", {
            weekday: "short",
            hour: "numeric",
            minute: "2-digit",
          })}. Let me know if you'd like to adjust the time.`,
        },
      }
    }

    return {
      success: true,
      data: {
        action: "continue",
        message: "I'm here to help you schedule tasks! Just tell me what you need to do.",
      },
    }
  } catch (error) {
    console.error("[v0] Chat error:", error)
    return {
      success: false,
      data: {
        action: "continue",
        message: "I'm having trouble processing that. Could you rephrase your task?",
      },
    }
  }
}

function extractTaskInfo(message: string) {
  const info: any = {
    hasTitle: false,
    hasTime: false,
    title: "",
    time: null,
    taskType: "any",
  }

  const timePatterns = [
    { regex: /(\d{1,2}):(\d{2})\s*(am|pm)/i, type: "specific" },
    { regex: /(\d{1,2})\s*(am|pm)/i, type: "hour" },
    { regex: /(morning|afternoon|evening|night)/i, type: "period" },
    { regex: /(tomorrow|today|tonight)/i, type: "relative" },
    { regex: /at\s+(\d{1,2})/i, type: "at" },
    { regex: /in\s+(\d+)\s+(hour|minute)/i, type: "duration" },
  ]

  for (const pattern of timePatterns) {
    const match = message.match(pattern.regex)
    if (match) {
      info.hasTime = true
      info.timeMatch = match
      info.timeType = pattern.type
      break
    }
  }

  const workKeywords = ["meeting", "call", "presentation", "work", "project", "deadline", "report"]
  const personalKeywords = ["workout", "exercise", "grocery", "doctor", "appointment", "personal"]

  if (workKeywords.some((keyword) => message.includes(keyword))) {
    info.taskType = "work"
  } else if (personalKeywords.some((keyword) => message.includes(keyword))) {
    info.taskType = "personal"
  }

  const titlePatterns = [
    /(?:schedule|add|create|plan)\s+(?:a\s+)?(.+?)(?:\s+(?:at|for|on|tomorrow|today)|\s*$)/i,
    /(?:i need to|i have to|i want to)\s+(.+?)(?:\s+(?:at|for|on|tomorrow|today)|\s*$)/i,
    /^(.+?)(?:\s+(?:at|for|on|tomorrow|today))/i,
  ]

  for (const pattern of titlePatterns) {
    const match = message.match(pattern)
    if (match && match[1]) {
      info.hasTitle = true
      info.title = match[1].trim()
      break
    }
  }

  if (!info.hasTitle && message.length < 50 && !message.includes("?")) {
    info.hasTitle = true
    info.title = message
  }

  return info
}

function calculateOptimalTime(
  taskInfo: any,
  userRoutine: { wakeTime: string; sleepTime: string; workStartTime: string; workEndTime: string },
  existingTasks: Array<{ scheduledTime: string }>,
): Date {
  const now = new Date()
  let scheduledTime = new Date()

  if (taskInfo.timeType === "specific") {
    const [_, hour, minute, period] = taskInfo.timeMatch
    let hours = Number.parseInt(hour)
    if (period.toLowerCase() === "pm" && hours !== 12) hours += 12
    if (period.toLowerCase() === "am" && hours === 12) hours = 0

    scheduledTime.setHours(hours, Number.parseInt(minute), 0, 0)
  } else if (taskInfo.timeType === "hour") {
    const [_, hour, period] = taskInfo.timeMatch
    let hours = Number.parseInt(hour)
    if (period.toLowerCase() === "pm" && hours !== 12) hours += 12
    if (period.toLowerCase() === "am" && hours === 12) hours = 0

    scheduledTime.setHours(hours, 0, 0, 0)
  } else if (taskInfo.timeType === "period") {
    const period = taskInfo.timeMatch[1].toLowerCase()
    const periodTimes: any = {
      morning: 9,
      afternoon: 14,
      evening: 18,
      night: 20,
    }
    scheduledTime.setHours(periodTimes[period] || 14, 0, 0, 0)
  } else if (taskInfo.timeType === "relative") {
    const relative = taskInfo.timeMatch[1].toLowerCase()
    if (relative === "tomorrow") {
      scheduledTime.setDate(scheduledTime.getDate() + 1)
      scheduledTime.setHours(10, 0, 0, 0)
    } else if (relative === "tonight") {
      scheduledTime.setHours(19, 0, 0, 0)
    } else if (relative === "today") {
      const currentHour = now.getHours()
      scheduledTime.setHours(currentHour + 1, 0, 0, 0)
    }
  } else if (taskInfo.timeType === "at") {
    const hour = Number.parseInt(taskInfo.timeMatch[1])
    scheduledTime.setHours(hour, 0, 0, 0)
  } else if (taskInfo.timeType === "duration") {
    const amount = Number.parseInt(taskInfo.timeMatch[1])
    const unit = taskInfo.timeMatch[2]
    if (unit === "hour") {
      scheduledTime = new Date(now.getTime() + amount * 60 * 60 * 1000)
    } else {
      scheduledTime = new Date(now.getTime() + amount * 60 * 1000)
    }
  } else {
    const currentHour = now.getHours()
    const sleep = parseTime(userRoutine.sleepTime)

    // If it's still reasonable hours today (before 9 PM), schedule for today
    if (currentHour < 21) {
      // Schedule 1-2 hours from now
      scheduledTime.setHours(currentHour + 1, 30, 0, 0)
    } else {
      // Too late today, schedule for tomorrow morning
      scheduledTime.setDate(scheduledTime.getDate() + 1)
      const workStart = parseTime(userRoutine.workStartTime)
      scheduledTime.setHours(workStart.hours, 0, 0, 0)
    }
  }

  if (
    scheduledTime < now &&
    (taskInfo.timeType === "specific" || taskInfo.timeType === "hour" || taskInfo.timeType === "at")
  ) {
    scheduledTime.setDate(scheduledTime.getDate() + 1)
  }

  scheduledTime = avoidConflicts(scheduledTime, existingTasks)

  return scheduledTime
}

function suggestTimeSlots(
  userRoutine: { wakeTime: string; sleepTime: string; workStartTime: string; workEndTime: string },
  existingTasks: Array<{ scheduledTime: string }>,
  taskType: string,
): string[] {
  const suggestions: string[] = []
  const now = new Date()

  const wake = parseTime(userRoutine.wakeTime)
  const sleep = parseTime(userRoutine.sleepTime)
  const workStart = parseTime(userRoutine.workStartTime)
  const workEnd = parseTime(userRoutine.workEndTime)

  const morning = new Date(now)
  morning.setHours(wake.hours + 1, 0, 0, 0)
  if (morning > now) {
    suggestions.push(formatTimeSlot(morning))
  }

  const midWork = new Date(now)
  midWork.setHours(workStart.hours + 2, 0, 0, 0)
  if (midWork > now) {
    suggestions.push(formatTimeSlot(midWork))
  }

  const evening = new Date(now)
  evening.setHours(workEnd.hours + 1, 0, 0, 0)
  if (evening > now && evening.getHours() < sleep.hours) {
    suggestions.push(formatTimeSlot(evening))
  }

  while (suggestions.length < 3) {
    const nextSlot = new Date(now)
    nextSlot.setHours(now.getHours() + suggestions.length + 2, 0, 0, 0)
    suggestions.push(formatTimeSlot(nextSlot))
  }

  return suggestions
}

function parseTime(timeStr: string): { hours: number; minutes: number } {
  const [time, period] = timeStr.split(" ")
  const [hours, minutes] = time.split(":").map(Number)
  let adjustedHours = hours

  if (period === "PM" && hours !== 12) adjustedHours += 12
  if (period === "AM" && hours === 12) adjustedHours = 0

  return { hours: adjustedHours, minutes: minutes || 0 }
}

function formatTimeSlot(date: Date): string {
  return date.toLocaleString("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
}

function avoidConflicts(proposedTime: Date, existingTasks: Array<{ scheduledTime: string }>): Date {
  const buffer = 30 * 60 * 1000 // 30 minutes
  let adjustedTime = new Date(proposedTime)

  let hasConflict = true
  let attempts = 0

  while (hasConflict && attempts < 10) {
    hasConflict = existingTasks.some((task) => {
      const taskTime = new Date(task.scheduledTime).getTime()
      const proposedTimeMs = adjustedTime.getTime()
      return Math.abs(taskTime - proposedTimeMs) < buffer
    })

    if (hasConflict) {
      adjustedTime = new Date(adjustedTime.getTime() + buffer)
    }
    attempts++
  }

  return adjustedTime
}

export async function parseTaskWithAI(
  input: string,
  userRoutine: { wakeTime: string; sleepTime: string; workStartTime: string; workEndTime: string },
  existingTasks: Array<{ scheduledTime: string }>,
) {
  const taskInfo = extractTaskInfo(input.toLowerCase())
  const scheduledTime = calculateOptimalTime(taskInfo, userRoutine, existingTasks)

  return {
    success: true,
    data: {
      title: taskInfo.title || input,
      scheduledTime: scheduledTime.toISOString(),
    },
  }
}

export async function generateGoalSubTasks(goalTitle: string, difficulty: "easy" | "medium" | "hard") {
  const systemInstruction = `You are Aura, an AI task breakdown specialist.
Generate a list of ${difficulty === "easy" ? "5" : difficulty === "medium" ? "7" : "10"} daily sub-tasks to achieve the goal.
Make tasks progressively more challenging.
Output as a JSON array of strings: ["Day 1: task", "Day 2: task", ...]`

  const prompt = `Break down this goal into daily sub-tasks: "${goalTitle}"
Difficulty level: ${difficulty}
Generate ${difficulty === "easy" ? "5" : difficulty === "medium" ? "7" : "10"} progressive tasks.`

  const geminiResponse = await callGeminiAPI(prompt, systemInstruction)

  if (geminiResponse) {
    try {
      const jsonMatch = geminiResponse.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        const tasks = JSON.parse(jsonMatch[0])
        if (Array.isArray(tasks)) {
          return { success: true, data: tasks }
        }
      }
    } catch (error) {
      console.log("[v0] Failed to parse Gemini goal tasks, using fallback")
    }
  }

  const taskCounts = { easy: 5, medium: 7, hard: 10 }
  const count = taskCounts[difficulty]
  const phases = ["Research and planning", "Initial setup", "Core development", "Refinement", "Final review"]
  const subTasks: string[] = []

  for (let i = 0; i < count; i++) {
    const dayNum = i + 1
    const phaseIndex = Math.floor((i / count) * phases.length)
    const phase = phases[Math.min(phaseIndex, phases.length - 1)]
    subTasks.push(`Day ${dayNum}: ${phase} for ${goalTitle}`)
  }

  return { success: true, data: subTasks }
}

export async function generateGoalQuiz(goalTitle: string) {
  const systemInstruction = `You are Aura, an AI quiz generator for goal completion assessment.
Generate 4 multiple-choice questions specifically about "${goalTitle}".
Questions should test knowledge, understanding, and practical application related to this specific goal topic.
Make questions relevant and educational.

Output as JSON array with format:
[
  {
    "question": "specific question about the goal topic",
    "options": ["option1", "option2", "option3", "option4"],
    "correctAnswer": 0
  }
]

Example for "Learn Python Programming":
[
  {
    "question": "What is the correct way to define a function in Python?",
    "options": ["function myFunc():", "def myFunc():", "func myFunc():", "define myFunc():"],
    "correctAnswer": 1
  }
]`

  const prompt = `Generate 4 topic-specific multiple-choice questions for someone who completed: "${goalTitle}"
Make questions educational and relevant to the actual goal topic, not generic reflection questions.`

  const geminiResponse = await callGeminiAPI(prompt, systemInstruction)

  if (geminiResponse) {
    try {
      const jsonMatch = geminiResponse.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        const quiz = JSON.parse(jsonMatch[0])
        if (Array.isArray(quiz) && quiz.length > 0) {
          return { success: true, data: quiz.slice(0, 4) }
        }
      }
    } catch (error) {
      console.log("[v0] Failed to parse Gemini quiz, using fallback")
    }
  }

  const quiz = [
    {
      question: `What was the most important concept you learned while working on "${goalTitle}"?`,
      options: [
        "Fundamental principles and theory",
        "Practical application techniques",
        "Problem-solving strategies",
        "All of the above",
      ],
      correctAnswer: 3,
    },
    {
      question: `Which skill improved the most during "${goalTitle}"?`,
      options: ["Technical skills", "Time management", "Critical thinking", "Consistency and discipline"],
      correctAnswer: 3,
    },
    {
      question: "What would be the best next step to build on this achievement?",
      options: [
        "Take on a more advanced related goal",
        "Practice and reinforce what you learned",
        "Share knowledge with others",
        "All of the above",
      ],
      correctAnswer: 3,
    },
    {
      question: "How would you rate your understanding of the core concepts?",
      options: [
        "Beginner - need more practice",
        "Intermediate - comfortable with basics",
        "Advanced - ready for complex challenges",
        "Expert - can teach others",
      ],
      correctAnswer: 1,
    },
  ]

  return { success: true, data: quiz }
}

export async function generateGoalSuggestions(goalTitle: string, score: number, totalQuestions: number) {
  const percentage = Math.round((score / totalQuestions) * 100)

  const systemInstruction = `You are Aura, an AI goal improvement advisor.
Based on the goal "${goalTitle}" and quiz score of ${score}/${totalQuestions} (${percentage}%), provide 3-4 specific, actionable suggestions to improve and build upon this goal.

Output as JSON array of strings: ["suggestion 1", "suggestion 2", "suggestion 3"]
Make suggestions:
- Specific to the goal topic
- Actionable and practical
- Progressive (building on current achievement)
- Encouraging and motivating`

  const prompt = `Goal completed: "${goalTitle}"
Quiz score: ${score}/${totalQuestions} (${percentage}%)

Provide 3-4 specific suggestions to improve and advance in this goal area.`

  const geminiResponse = await callGeminiAPI(prompt, systemInstruction)

  if (geminiResponse) {
    try {
      const jsonMatch = geminiResponse.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        const suggestions = JSON.parse(jsonMatch[0])
        if (Array.isArray(suggestions)) {
          return { success: true, data: suggestions.slice(0, 4) }
        }
      }
    } catch (error) {
      console.log("[v0] Failed to parse Gemini suggestions, using fallback")
    }
  }

  const suggestions: string[] = []

  if (percentage >= 75) {
    suggestions.push(`Excellent performance! Consider taking on an advanced goal related to ${goalTitle}.`)
    suggestions.push(`Share your knowledge by teaching or mentoring others in this area.`)
    suggestions.push(`Apply what you learned to a real-world project or challenge.`)
  } else if (percentage >= 50) {
    suggestions.push(`Good progress! Review the concepts you found challenging and practice them more.`)
    suggestions.push(`Break down ${goalTitle} into smaller sub-topics and master each one.`)
    suggestions.push(`Find additional resources or tutorials to deepen your understanding.`)
  } else {
    suggestions.push(`Keep practicing! Revisit the fundamentals of ${goalTitle} to build a stronger foundation.`)
    suggestions.push(`Set aside dedicated time each day to work on related exercises.`)
    suggestions.push(`Don't be discouraged - mastery takes time and consistent effort.`)
  }

  suggestions.push(`Track your progress regularly and celebrate small wins along the way.`)

  return { success: true, data: suggestions.slice(0, 4) }
}

export async function generateProductivityInsights(tasksData: any[], goalsData: any[]) {
  const systemInstruction = `You are Aura, an AI productivity analyst.
Analyze the data and provide 3-4 actionable insights.
Output as JSON array of strings: ["insight 1", "insight 2", ...]
Keep insights short, specific, and encouraging.`

  const completedTasks = tasksData.filter((t) => t.completed).length
  const totalTasks = tasksData.length
  const activeGoals = goalsData.filter((g) => g.progress < 100).length
  const completedGoals = goalsData.filter((g) => g.progress === 100).length

  const prompt = `Analyze this productivity data:
- Completed tasks: ${completedTasks}/${totalTasks}
- Active goals: ${activeGoals}
- Completed goals: ${completedGoals}

Provide 3-4 actionable insights.`

  const geminiResponse = await callGeminiAPI(prompt, systemInstruction)

  if (geminiResponse) {
    try {
      const jsonMatch = geminiResponse.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        const insights = JSON.parse(jsonMatch[0])
        if (Array.isArray(insights)) {
          return { success: true, data: insights.slice(0, 4) }
        }
      }
    } catch (error) {
      console.log("[v0] Failed to parse Gemini insights, using fallback")
    }
  }

  const insights: string[] = []
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  if (completionRate >= 80) {
    insights.push(`Excellent work! You're completing ${completionRate}% of your tasks.`)
  } else if (completionRate >= 50) {
    insights.push(`You're making good progress with a ${completionRate}% completion rate.`)
  } else {
    insights.push(`Focus on completing existing tasks - currently at ${completionRate}% completion.`)
  }

  if (activeGoals > 3) {
    insights.push(`You have ${activeGoals} active goals. Consider focusing on 2-3 at a time for better results.`)
  } else if (activeGoals > 0) {
    insights.push(`Great focus! You're working on ${activeGoals} goal${activeGoals > 1 ? "s" : ""} simultaneously.`)
  }

  if (completedGoals > 0) {
    insights.push(`You've completed ${completedGoals} goal${completedGoals > 1 ? "s" : ""}! Keep up the momentum.`)
  }

  insights.push("Try scheduling your most important tasks during your peak energy hours for better productivity.")

  return { success: true, data: insights.slice(0, 4) }
}

export async function checkScheduleConflicts(
  newTaskTime: string,
  existingTasks: Array<{ scheduledTime: string; id?: string; title?: string }>,
  ignoreTaskId?: string,
) {
  const newTime = new Date(newTaskTime).getTime()
  const buffer = 30 * 60 * 1000 // 30 minutes

  for (const task of existingTasks) {
    if (ignoreTaskId && task.id === ignoreTaskId) continue
    const taskTime = new Date(task.scheduledTime).getTime()
    if (Math.abs(newTime - taskTime) < buffer) {
      return { hasConflict: true, conflictingTaskId: task.id, conflictingTaskTitle: task.title }
    }
  }

  return { hasConflict: false }
}

export async function suggestOptimalTimeSlots(
  userRoutine: { wakeTime: string; sleepTime: string; workStartTime: string; workEndTime: string },
  existingTasks: Array<{ scheduledTime: string }>,
  taskType: "work" | "personal" | "any",
) {
  const slots = suggestTimeSlots(userRoutine, existingTasks, taskType)
  return { success: true, data: slots }
}
