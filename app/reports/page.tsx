"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Target, CheckCircle2, Clock, Sparkles, Calendar } from "lucide-react"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { generateProductivityInsights } from "@/app/actions"
import { getTasks, getGoals, getCompletedTasksByDay, getTasksByMonth } from "@/lib/data-store"

export default function ReportsPage() {
  const [insights, setInsights] = useState<string[]>([])
  const [tasks, setTasks] = useState<any[]>([])
  const [goals, setGoals] = useState<any[]>([])
  const [weeklyData, setWeeklyData] = useState<any[]>([])
  const [monthlyData, setMonthlyData] = useState<any[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const loadedTasks = getTasks()
    const loadedGoals = getGoals()
    setTasks(loadedTasks)
    setGoals(loadedGoals)

    const dailyStats = getCompletedTasksByDay(7)
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    const today = new Date()
    const weeklyChartData = []

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateKey = date.toISOString().split("T")[0]
      const dayName = days[date.getDay()]

      const dayTasks = loadedTasks.filter((t) => {
        const taskDate = new Date(t.scheduledTime).toISOString().split("T")[0]
        return taskDate === dateKey
      })

      weeklyChartData.push({
        day: dayName,
        tasks: dayTasks.length,
        completed: dailyStats[dateKey] || 0,
      })
    }
    setWeeklyData(weeklyChartData)

    const monthlyStats = getTasksByMonth(6)
    const monthlyChartData = Object.entries(monthlyStats)
      .reverse()
      .map(([month, stats]) => ({
        month,
        productivity: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0,
      }))
    setMonthlyData(monthlyChartData)

    const result = await generateProductivityInsights(
      loadedTasks.map((t) => ({ completed: t.completed })),
      loadedGoals.map((g) => ({ progress: g.progress })),
    )
    if (result.success) {
      setInsights(result.data)
    }
  }

  const completedTasks = tasks.filter((t) => t.completed).length
  const activeTasks = tasks.filter((t) => !t.completed).length
  const activeGoals = goals.filter((g) => g.progress < 100).length
  const completedGoals = goals.filter((g) => g.progress === 100).length
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  const goalProgress = [
    { name: "Completed", value: completedGoals, color: "oklch(0.65 0.16 160)" },
    { name: "In Progress", value: activeGoals, color: "oklch(0.45 0.18 264)" },
    {
      name: "Not Started",
      value: Math.max(0, goals.length - completedGoals - activeGoals),
      color: "oklch(0.22 0.02 264)",
    },
  ]

  const stats = [
    { label: "Tasks Completed", value: completedTasks.toString(), icon: CheckCircle2, color: "text-accent" },
    { label: "Active Goals", value: activeGoals.toString(), icon: Target, color: "text-primary" },
    { label: "Avg. Completion Rate", value: `${completionRate}%`, icon: TrendingUp, color: "text-accent" },
    { label: "Total Tasks", value: tasks.length.toString(), icon: Clock, color: "text-primary" },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-balance mb-2">Analytics & Reports</h1>
        <p className="text-muted-foreground text-lg">Track your productivity patterns and AI-generated insights</p>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="p-6 bg-card border-border shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <Icon className={`h-5 w-5 ${stat.color}`} />
                <Badge variant="outline" className="bg-secondary/50">
                  This Month
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-bold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </Card>
          )
        })}
      </div>

      {/* AI Insights */}
      <Card className="p-6 bg-card border-border shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-5 w-5 text-accent" />
          <h2 className="text-xl font-semibold">AI-Generated Insights</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {insights.length > 0 ? (
            insights.map((insight, index) => (
              <Card key={index} className="p-4 bg-accent/5 border-accent/20">
                <p className="text-sm leading-relaxed">{insight}</p>
              </Card>
            ))
          ) : (
            <Card className="p-4 bg-accent/5 border-accent/20 md:col-span-2">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Complete more tasks and goals to receive personalized AI insights about your productivity patterns.
              </p>
            </Card>
          )}
        </div>
      </Card>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Productivity */}
        <Card className="p-6 bg-card border-border shadow-lg">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Weekly Task Overview
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.24 0.02 264)" />
              <XAxis dataKey="day" stroke="oklch(0.62 0.02 264)" />
              <YAxis stroke="oklch(0.62 0.02 264)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(0.16 0.02 264)",
                  border: "1px solid oklch(0.24 0.02 264)",
                  borderRadius: "8px",
                  color: "oklch(0.98 0.01 264)",
                }}
              />
              <Legend />
              <Bar dataKey="tasks" fill="oklch(0.45 0.18 264)" name="Total Tasks" radius={[8, 8, 0, 0]} />
              <Bar dataKey="completed" fill="oklch(0.65 0.16 160)" name="Completed" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Goal Distribution */}
        <Card className="p-6 bg-card border-border shadow-lg">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Target className="h-5 w-5 text-accent" />
            Goal Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={goalProgress}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {goalProgress.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(0.16 0.02 264)",
                  border: "1px solid oklch(0.24 0.02 264)",
                  borderRadius: "8px",
                  color: "oklch(0.98 0.01 264)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* Monthly Trend */}
        <Card className="p-6 bg-card border-border shadow-lg lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-accent" />
            Productivity Trend (6 Months)
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.24 0.02 264)" />
              <XAxis dataKey="month" stroke="oklch(0.62 0.02 264)" />
              <YAxis stroke="oklch(0.62 0.02 264)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(0.16 0.02 264)",
                  border: "1px solid oklch(0.24 0.02 264)",
                  borderRadius: "8px",
                  color: "oklch(0.98 0.01 264)",
                }}
              />
              <Line
                type="monotone"
                dataKey="productivity"
                stroke="oklch(0.65 0.16 160)"
                strokeWidth={3}
                dot={{ fill: "oklch(0.65 0.16 160)", r: 6 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}
