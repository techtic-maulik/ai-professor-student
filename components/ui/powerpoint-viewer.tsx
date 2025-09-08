"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download, Maximize2, Minimize2, FileText, Loader2, Presentation } from "lucide-react"
import { QuizPopup } from "./quiz-popup"
import { useTranslation } from "react-i18next"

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
  student_attempt_status?: string
  is_mandatory?: boolean
  quiz_group: QuizGroup
}

interface PowerPointViewerProps {
  powerpointUrl: string
  title?: string
  className?: string
  description?: string
  anchorPoints?: AnchorPoint[]
  onQuizComplete?: () => void
}

export function PowerPointViewer({
  powerpointUrl,
  title,
  className = "",
  description = "",
  anchorPoints = [],
  onQuizComplete
}: PowerPointViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [showQuizPopup, setShowQuizPopup] = useState(false)
  const [currentQuiz, setCurrentQuiz] = useState<AnchorPoint | null>(null)
  const [processedQuizzes, setProcessedQuizzes] = useState<Set<string>>(new Set())
  const { t } = useTranslation()

  // Set default title if none provided
  const displayTitle = title || t('powerpoint_viewer.document')

  const iframeRef = useRef<HTMLIFrameElement>(null)

  // Reset processed quizzes when anchor points change (after quiz completion)
  useEffect(() => {
    setProcessedQuizzes(new Set())
  }, [anchorPoints])

  // Quiz detection logic
  const checkForQuiz = useCallback((slideNumber: number) => {
    // Skip if already showing a quiz
    if (showQuizPopup) return

    // Find anchor point for current slide
    const anchorPoint = anchorPoints.find(ap => ap.slide_number === slideNumber)
    if (!anchorPoint) return

    const quizId = anchorPoint._id

    // Skip if already processed this quiz
    if (processedQuizzes.has(quizId)) return

    // Skip if quiz is completed
    if (anchorPoint.student_attempt_status === 'COMPLETED') {
      setProcessedQuizzes(prev => new Set([...prev, quizId]))
      return
    }

    // Trigger quiz
    setProcessedQuizzes(prev => new Set([...prev, quizId]))
    setCurrentQuiz(anchorPoint)
    setShowQuizPopup(true)
  }, [anchorPoints, showQuizPopup, processedQuizzes])

  // Listen for messages from iframe for slide detection
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin.includes('officeapps.live.com') || event.origin.includes('office.com')) {
        try {
          const data = event.data
          // Look for slide information in various message formats
          let slideNumber = null

          if (data?.slideNumber) {
            slideNumber = data.slideNumber
          } else if (data?.currentSlide) {
            slideNumber = data.currentSlide
          } else if (data?.message && typeof data.message === 'string') {
            const slideMatch = data.message.match(/slide\s*(\d+)/i)
            if (slideMatch) {
              slideNumber = parseInt(slideMatch[1])
            }
          }

          if (slideNumber && slideNumber > 0) {
            checkForQuiz(slideNumber)
          }
        } catch (error) {
          // Silent fail for message parsing errors
        }
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [checkForQuiz])

  const handleDownload = () => {
    const link = document.createElement("a")
    link.href = powerpointUrl
    link.download = displayTitle.replace(/\s+/g, "-").toLowerCase() + ".pptx"
    link.target = "_blank"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  const handleIframeLoad = () => {
    setIsLoading(false)
  }

  const handleQuizComplete = () => {
    setShowQuizPopup(false)
    setCurrentQuiz(null)
    onQuizComplete?.()
  }

  return (
    <div className={`${isFullscreen ? "fixed inset-0 z-50 bg-white" : ""} ${className}`}>
      <Card className={`h-full ${isFullscreen ? "rounded-none border-0" : ""}`}>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
              <div className="p-2 bg-orange-50 rounded-lg w-fit">
                <Presentation className="w-5 h-5 text-orange-600" />
              </div>
              <div className="w-full sm:w-auto">
                <CardTitle className="text-base sm:text-lg font-semibold text-gray-900">{displayTitle}</CardTitle>
                {description.split('\n').map((line, index) => (
                  <p key={index} className="text-xs sm:text-sm text-gray-500 mt-2">
                    {line}
                  </p>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-end space-x-2 w-full sm:w-auto">
              <Badge variant="secondary" className="bg-orange-50 text-orange-700 border-orange-200 text-xs">
                {t('module_pages.powerpoint')}
              </Badge>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleFullscreen}
                  className="hover:bg-gray-50 bg-transparent w-8 h-8 sm:w-auto sm:h-auto p-0 sm:px-3 sm:py-2"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="hover:bg-gray-50 bg-transparent w-8 h-8 sm:w-auto sm:h-auto p-0 sm:px-3 sm:py-2"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div
            className={`relative bg-gray-50 ${isFullscreen ? "h-[calc(100vh-120px)]" : "h-[400px] sm:h-[600px]"} rounded-b-lg overflow-hidden`}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-orange-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-700">{t('powerpoint_viewer.loading_powerpoint')}</p>
                  <p className="text-xs text-gray-500 mt-1">{t('powerpoint_viewer.please_wait')}</p>
                </div>
              </div>
            )}

            {/* PowerPoint Viewer */}
            <iframe
              ref={iframeRef}
              src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(powerpointUrl)}`}
              className="w-full h-full border-0"
              onLoad={handleIframeLoad}
              title={displayTitle}
              allowFullScreen
            />

            {/* Subtle border overlay */}
            <div className="absolute inset-0 border border-gray-200 rounded-b-lg pointer-events-none" />
          </div>
        </CardContent>
      </Card>

      {/* Quiz Popup */}
      {currentQuiz && (
        <QuizPopup
          isOpen={showQuizPopup}
          onClose={() => setShowQuizPopup(false)}
          onComplete={handleQuizComplete}
          anchorPoint={currentQuiz}
        />
      )}
    </div>
  )
}
