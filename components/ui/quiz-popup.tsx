"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FileText } from "lucide-react"
import { QuizComponent } from "./quiz-component"

interface QuizQuestion {
  _id: string
  question: string
  type: string
  options: string[]
  answer: any[]
  sequence: number
}

interface QuizGroup {
  _id: string
  subject: string
  difficulty: string
  category: string
  quizzes: QuizQuestion[]
}

interface AnchorPoint {
  _id: string
  title: string
  description: string
  content_type: string
  content_reference: string
  timestamp_seconds?: number
  page_number?: number
  slide_number?: number
  is_mandatory?: boolean
  quiz_group: QuizGroup
}

interface QuizPopupProps {
  isOpen: boolean
  onClose: () => void
  onComplete: () => void
  anchorPoint: AnchorPoint
}

export function QuizPopup({
  isOpen,
  onClose,
  onComplete,
  anchorPoint
}: QuizPopupProps) {
  const [isQuizSubmitted, setIsQuizSubmitted] = useState(false)

  // Reset submission state when anchor point changes
  useEffect(() => {
    setIsQuizSubmitted(false)
  }, [anchorPoint?._id])

  // Add null checks for anchorPoint and its properties
  if (!anchorPoint || !anchorPoint.quiz_group) {
    return null
  }

  if (!isOpen) {
    return null
  }

  const handleQuizComplete = (result: any) => {
    // Mark quiz as submitted
    setIsQuizSubmitted(true)
    console.log("Quiz completed with result:", result)
  }

  // Determine if the popup can be closed
  const canClose = !anchorPoint.is_mandatory || isQuizSubmitted

  const handleOpenChange = (open: boolean) => {
    // Only allow closing if it's not mandatory or quiz is submitted
    if (!open && canClose) {
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-4xl max-h-[90vh] overflow-y-auto"
        onEscapeKeyDown={(e) => {
          // Prevent escape key from closing if mandatory and not submitted
          if (!canClose) {
            e.preventDefault()
          }
        }}
        onPointerDownOutside={(e) => {
          // Prevent clicking outside from closing if mandatory and not submitted
          if (!canClose) {
            e.preventDefault()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            {anchorPoint.quiz_group.subject}
            {anchorPoint.is_mandatory && !isQuizSubmitted && (
              <span className="text-red-500 text-sm font-normal">(Required)</span>
            )}
          </DialogTitle>

        </DialogHeader>

        <QuizComponent
          key={anchorPoint._id} // Force re-render when anchor point changes
          quizGroup={anchorPoint.quiz_group}
          anchorId={anchorPoint._id}
          onComplete={handleQuizComplete}
          onClose={() => {
            if (canClose) {
              onClose()
              onComplete() // Call onComplete when popup is actually closed
            }
          }}
          isPopup={true}
          title={anchorPoint.title}
          description={anchorPoint.description}
        />
      </DialogContent>
    </Dialog>
  )
}
