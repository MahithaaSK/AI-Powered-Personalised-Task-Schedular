"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Trophy, CheckCircle2, XCircle, Lightbulb } from "lucide-react"
import type { Goal } from "@/lib/types"
import { cn } from "@/lib/utils"
import { generateGoalQuiz, generateGoalSuggestions } from "@/app/actions"

interface QuizDialogProps {
  goal: Goal
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number
}

export function QuizDialog({ goal, open, onOpenChange }: QuizDialogProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [score, setScore] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  useEffect(() => {
    if (open) {
      loadQuiz()
    }
  }, [open])

  const loadQuiz = async () => {
    setIsLoading(true)
    const result = await generateGoalQuiz(goal.title)
    if (result.success) {
      setQuestions(result.data)
    }
    setIsLoading(false)
  }

  const loadSuggestions = async (finalScore: number) => {
    setLoadingSuggestions(true)
    const result = await generateGoalSuggestions(goal.title, finalScore, questions.length)
    if (result.success) {
      setSuggestions(result.data)
    }
    setLoadingSuggestions(false)
  }

  const handleAnswerSelect = (index: number) => {
    if (selectedAnswer !== null) return
    setSelectedAnswer(index)
  }

  const handleNext = () => {
    const isCorrect = selectedAnswer === questions[currentQuestion].correctAnswer
    const newScore = isCorrect ? score + 1 : score

    if (currentQuestion < questions.length - 1) {
      setScore(newScore)
      setCurrentQuestion((prev) => prev + 1)
      setSelectedAnswer(null)
    } else {
      const finalScore = isCorrect ? newScore + 1 : newScore
      setScore(finalScore)
      setShowResult(true)
      loadSuggestions(finalScore)
    }
  }

  const handleClose = () => {
    setCurrentQuestion(0)
    setSelectedAnswer(null)
    setShowResult(false)
    setScore(0)
    setSuggestions([])
    onOpenChange(false)
  }

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-card border-border">
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Trophy className="h-12 w-12 text-accent mx-auto mb-4 animate-pulse" />
              <p className="text-muted-foreground">Generating personalized quiz...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  const currentQ = questions[currentQuestion]

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Trophy className="h-6 w-6 text-accent" />
            Goal Completion Quiz
          </DialogTitle>
          <DialogDescription>Test your knowledge about "{goal.title}"</DialogDescription>
        </DialogHeader>

        {!showResult ? (
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Question {currentQuestion + 1} of {questions.length}
              </span>
              <span>Score: {score}</span>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-balance">{currentQ.question}</h3>

              <div className="space-y-2">
                {currentQ.options.map((option, index) => (
                  <Card
                    key={index}
                    onClick={() => handleAnswerSelect(index)}
                    className={cn(
                      "p-4 cursor-pointer transition-all hover:bg-secondary",
                      selectedAnswer === index && "bg-primary/20 border-primary",
                      selectedAnswer !== null && index === currentQ.correctAnswer && "bg-accent/20 border-accent",
                      selectedAnswer !== null &&
                        selectedAnswer === index &&
                        index !== currentQ.correctAnswer &&
                        "bg-destructive/20 border-destructive",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span>{option}</span>
                      {selectedAnswer !== null && index === currentQ.correctAnswer && (
                        <CheckCircle2 className="h-5 w-5 text-accent" />
                      )}
                      {selectedAnswer === index && index !== currentQ.correctAnswer && (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <Button
              onClick={handleNext}
              disabled={selectedAnswer === null}
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {currentQuestion < questions.length - 1 ? "Next Question" : "See Results"}
            </Button>
          </div>
        ) : (
          <div className="space-y-6 py-8">
            <div className="text-center">
              <Trophy className="h-20 w-20 text-accent mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-2">Quiz Complete!</h3>
              <p className="text-muted-foreground">
                You scored {score} out of {questions.length} ({Math.round((score / questions.length) * 100)}%)
              </p>
            </div>

            <Card className="p-6 bg-accent/10 border-accent">
              <p className="text-sm leading-relaxed">
                {score === questions.length
                  ? "Perfect score! You've demonstrated excellent understanding of the topic."
                  : score >= questions.length / 2
                    ? "Great job! You've shown good knowledge and understanding."
                    : "Keep learning! Every step forward is progress."}
              </p>
            </Card>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <Lightbulb className="h-5 w-5 text-accent" />
                <span>Suggestions to Improve</span>
              </div>

              {loadingSuggestions ? (
                <Card className="p-4 bg-secondary/50">
                  <p className="text-sm text-muted-foreground animate-pulse">Generating personalized suggestions...</p>
                </Card>
              ) : (
                <div className="space-y-2">
                  {suggestions.map((suggestion, index) => (
                    <Card key={index} className="p-4 bg-secondary/50 border-border">
                      <div className="flex gap-3">
                        <span className="text-accent font-semibold flex-shrink-0">{index + 1}.</span>
                        <p className="text-sm leading-relaxed">{suggestion}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <Button onClick={handleClose} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
