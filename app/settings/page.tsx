"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Clock, Moon, Sun, Briefcase, Bell, Palette, Save } from "lucide-react"
import type { DailyRoutine } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { getRoutine, saveRoutine, getSettings, saveSettings } from "@/lib/data-store"

export default function SettingsPage() {
  const [routine, setRoutine] = useState<DailyRoutine>({
    wakeTime: "07:00",
    sleepTime: "23:00",
    workStartTime: "09:00",
    workEndTime: "17:00",
  })

  const [notifications, setNotifications] = useState({
    taskReminders: true,
    goalMilestones: true,
    dailySummary: true,
    weeklyReport: false,
  })

  const { toast } = useToast()

  // Load settings on mount
  useEffect(() => {
    const loadedRoutine = getRoutine()
    const loadedSettings = getSettings()
    setRoutine(loadedRoutine)
    setNotifications(loadedSettings)
  }, [])

  const handleRoutineChange = (field: keyof DailyRoutine, value: string) => {
    setRoutine((prev) => ({ ...prev, [field]: value }))
  }

  const handleNotificationToggle = (field: keyof typeof notifications) => {
    setNotifications((prev) => ({ ...prev, [field]: !prev[field] }))
  }

  const handleSave = () => {
    saveRoutine(routine)
    saveSettings(notifications)
    toast({
      title: "Settings Saved",
      description: "Your preferences have been updated successfully",
    })
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-4xl font-bold text-balance mb-2">Settings</h1>
        <p className="text-muted-foreground text-lg">Customize your daily routine and preferences</p>
      </div>

      {/* Daily Routine */}
      <Card className="p-6 bg-card border-border shadow-lg">
        <div className="flex items-center gap-2 mb-6">
          <Clock className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Daily Routine</h2>
        </div>

        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="wakeTime" className="flex items-center gap-2">
                <Sun className="h-4 w-4 text-accent" />
                Wake Time
              </Label>
              <Input
                id="wakeTime"
                type="time"
                value={routine.wakeTime}
                onChange={(e) => handleRoutineChange("wakeTime", e.target.value)}
                className="bg-secondary border-border"
              />
              <p className="text-xs text-muted-foreground">When do you typically wake up?</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sleepTime" className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-primary" />
                Sleep Time
              </Label>
              <Input
                id="sleepTime"
                type="time"
                value={routine.sleepTime}
                onChange={(e) => handleRoutineChange("sleepTime", e.target.value)}
                className="bg-secondary border-border"
              />
              <p className="text-xs text-muted-foreground">When do you usually go to bed?</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="workStartTime" className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-accent" />
                Work Start Time
              </Label>
              <Input
                id="workStartTime"
                type="time"
                value={routine.workStartTime}
                onChange={(e) => handleRoutineChange("workStartTime", e.target.value)}
                className="bg-secondary border-border"
              />
              <p className="text-xs text-muted-foreground">When does your workday begin?</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="workEndTime" className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" />
                Work End Time
              </Label>
              <Input
                id="workEndTime"
                type="time"
                value={routine.workEndTime}
                onChange={(e) => handleRoutineChange("workEndTime", e.target.value)}
                className="bg-secondary border-border"
              />
              <p className="text-xs text-muted-foreground">When does your workday end?</p>
            </div>
          </div>

          <Card className="p-4 bg-accent/5 border-accent/20">
            <p className="text-sm leading-relaxed">
              <span className="font-semibold text-accent">AI Tip:</span> Based on your routine, we'll optimize task
              scheduling during your most productive hours and avoid scheduling during rest periods.
            </p>
          </Card>
        </div>
      </Card>

      {/* Notifications */}
      <Card className="p-6 bg-card border-border shadow-lg">
        <div className="flex items-center gap-2 mb-6">
          <Bell className="h-5 w-5 text-accent" />
          <h2 className="text-xl font-semibold">Notifications</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3">
            <div className="space-y-1">
              <Label htmlFor="taskReminders" className="text-base font-medium">
                Task Reminders
              </Label>
              <p className="text-sm text-muted-foreground">Get notified before scheduled tasks</p>
            </div>
            <Switch
              id="taskReminders"
              checked={notifications.taskReminders}
              onCheckedChange={() => handleNotificationToggle("taskReminders")}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between py-3">
            <div className="space-y-1">
              <Label htmlFor="goalMilestones" className="text-base font-medium">
                Goal Milestones
              </Label>
              <p className="text-sm text-muted-foreground">Celebrate when you complete goal sub-tasks</p>
            </div>
            <Switch
              id="goalMilestones"
              checked={notifications.goalMilestones}
              onCheckedChange={() => handleNotificationToggle("goalMilestones")}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between py-3">
            <div className="space-y-1">
              <Label htmlFor="dailySummary" className="text-base font-medium">
                Daily Summary
              </Label>
              <p className="text-sm text-muted-foreground">Receive end-of-day productivity summary</p>
            </div>
            <Switch
              id="dailySummary"
              checked={notifications.dailySummary}
              onCheckedChange={() => handleNotificationToggle("dailySummary")}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between py-3">
            <div className="space-y-1">
              <Label htmlFor="weeklyReport" className="text-base font-medium">
                Weekly Report
              </Label>
              <p className="text-sm text-muted-foreground">Get AI-generated insights every week</p>
            </div>
            <Switch
              id="weeklyReport"
              checked={notifications.weeklyReport}
              onCheckedChange={() => handleNotificationToggle("weeklyReport")}
            />
          </div>
        </div>
      </Card>

      {/* Appearance */}
      <Card className="p-6 bg-card border-border shadow-lg">
        <div className="flex items-center gap-2 mb-6">
          <Palette className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Appearance</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3">
            <div className="space-y-1">
              <Label className="text-base font-medium">Theme</Label>
              <p className="text-sm text-muted-foreground">Currently using premium dark theme</p>
            </div>
            <div className="flex gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent border-2 border-accent" />
            </div>
          </div>
        </div>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="bg-accent text-accent-foreground hover:bg-accent/90 px-8">
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>
    </div>
  )
}
