"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download, Maximize2, Minimize2, FileText, Loader2, ChevronLeft, ChevronRight } from "lucide-react"
import { QuizPopup } from "./quiz-popup"
import { Document, Page, pdfjs } from 'react-pdf'
import { useTranslation } from "react-i18next"

// Set up PDF.js worker - using unpkg CDN with correct URL format
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://app.unpkg.com/pdfjs-dist@${pdfjs.version}/files/build/pdf.worker.min.mjs`
}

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

interface PDFViewerProps {
  pdfUrl: string
  title?: string
  className?: string
  description?: string
  anchorPoints?: AnchorPoint[]
  onQuizComplete?: () => void
}

export function PDFViewer({
  pdfUrl,
  title,
  className = "",
  description = "",
  anchorPoints = [],
  onQuizComplete
}: PDFViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [showQuizPopup, setShowQuizPopup] = useState(false)
  const [currentQuiz, setCurrentQuiz] = useState<AnchorPoint | null>(null)
  const [scale, setScale] = useState(1.0)
  const [processedQuizzes, setProcessedQuizzes] = useState<Set<string>>(new Set())
  const [lastQuizPage, setLastQuizPage] = useState<number>(-1)
  const [containerWidth, setContainerWidth] = useState(780)
  const containerRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation()

  // Set default title if none provided
  const displayTitle = title || t('pdf_viewer.document')

  // Reset processed quizzes when anchor points change (e.g., after quiz completion)
  useEffect(() => {
    setProcessedQuizzes(new Set())
    setLastQuizPage(-1)
  }, [anchorPoints])

  // Ensure PDF.js worker is set up properly
  useEffect(() => {
    if (typeof window !== 'undefined') {

      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`
    }
  }, [])

  // Cleanup body scroll when component unmounts
  useEffect(() => {
    return () => {
      // Restore body scroll when component unmounts
      document.body.style.overflow = 'unset'
    }
  }, [])

  // Measure container width and update on resize
  useEffect(() => {
    const updateContainerWidth = () => {
      if (containerRef.current) {
        const width = containerRef.current.offsetWidth
        setContainerWidth(Math.max(width * 0.90, 200)) // 85% of container width, minimum 400px
      }
    }

    // Initial measurement
    updateContainerWidth()

    // Add resize listener
    window.addEventListener('resize', updateContainerWidth)

    // Cleanup
    return () => window.removeEventListener('resize', updateContainerWidth)
  }, [])

  const handleDownload = () => {
    const link = document.createElement("a")
    link.href = pdfUrl
    link.download = displayTitle.replace(/\s+/g, "-").toLowerCase() + ".pdf"
    link.target = "_blank"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const toggleFullscreen = () => {
    const newFullscreenState = !isFullscreen
    setIsFullscreen(newFullscreenState)

    // Disable/enable body scroll when entering/leaving fullscreen
    if (newFullscreenState) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
  }

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setTotalPages(numPages)
    setIsLoading(false)
  }

  const onDocumentLoadError = (error: Error) => {
    setIsLoading(false)
  }

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  // Check for anchor points when page changes (robust quiz handling)
  useEffect(() => {
    // Skip if already showing a quiz
    if (showQuizPopup) {
      return
    }

    // Find anchor point for current page
    const anchorPoint = anchorPoints.find(ap => ap.page_number === currentPage)

    if (!anchorPoint) {
      return
    }

    const quizId = anchorPoint._id
    const pageNumber = anchorPoint.page_number || 0

    // Skip if already processed this quiz
    if (processedQuizzes.has(quizId)) {
      return
    }

    // Skip if quiz is completed
    if (anchorPoint.student_attempt_status === 'COMPLETED') {
      setProcessedQuizzes(prev => new Set([...prev, quizId]))
      return
    }

    // Skip if we just checked this page recently
    if (lastQuizPage === pageNumber) {
      return
    }

    setLastQuizPage(pageNumber)
    setProcessedQuizzes(prev => new Set([...prev, quizId]))
    setCurrentQuiz(anchorPoint)
    setShowQuizPopup(true)
  }, [currentPage, anchorPoints, showQuizPopup, processedQuizzes, lastQuizPage])



  const handleQuizComplete = () => {
    setShowQuizPopup(false)
    setCurrentQuiz(null)
    onQuizComplete?.()
  }

  return (
    <div ref={containerRef} className={`${isFullscreen ? "fixed inset-0 z-50 bg-white" : ""} ${className}`}>
      <Card className={`h-full ${isFullscreen ? "rounded-none border-0" : ""}`}>
                 <CardHeader className="pb-3">
           <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
             {/* Left Section - Title and Description */}
             <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
               <div className="p-2 bg-red-50 rounded-lg w-fit">
                 <FileText className="w-5 h-5 text-red-600" />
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

             {/* Center Section - Navigation Controls for Fullscreen */}
             {isFullscreen && (
               <div className="flex items-center justify-center order-2 sm:order-none sm:flex-1">
                 <div className="flex items-center space-x-2">
                   <Button
                     variant="outline"
                     size="sm"
                     onClick={handlePreviousPage}
                     disabled={currentPage <= 1}
                     className="hover:bg-gray-50 bg-white shadow-sm w-10 h-10 sm:w-auto"
                   >
                     <ChevronLeft className="w-4 h-4" />
                   </Button>
                   <Button
                     variant="outline"
                     size="sm"
                     onClick={handleNextPage}
                     disabled={currentPage >= totalPages}
                     className="hover:bg-gray-50 bg-white shadow-sm w-10 h-10 sm:w-auto"
                   >
                     <ChevronRight className="w-4 h-4" />
                 </Button>
                 </div>
               </div>
             )}

             {/* Right Section - Badge and Action Buttons */}
             <div className="flex items-center justify-between sm:justify-end space-x-2 w-full sm:w-auto order-1 sm:order-none">
               <Badge variant="secondary" className="bg-red-50 text-red-700 border-red-200 text-xs">
                 {t('module_pages.pdf')}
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
            className={`relative bg-gray-50 ${isFullscreen ? "h-[calc(100vh-120px)]" : "min-h-[500px] max-h-[90vh]"} rounded-b-lg overflow-auto`}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm z-10">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-red-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-700">{t('pdf_viewer.loading_pdf')}</p>
                  <p className="text-xs text-gray-500 mt-1">{t('pdf_viewer.please_wait')}</p>
                </div>
              </div>
            )}

            <div className="flex justify-center p-4 w-full relative">
              <Document
                file={pdfUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                loading={
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                  </div>
                }
                error={
                  <div className="flex items-center justify-center p-8 text-red-600">
                    <p>{t('pdf_viewer.failed_to_load_pdf')}</p>
                  </div>
                }
                className="w-full flex justify-center"
              >
                                 <Page
                   pageNumber={currentPage}
                   scale={scale}
                   renderTextLayer={false}
                   renderAnnotationLayer={false}
                   className="border border-gray-200 rounded shadow-sm"
                   width={containerWidth}
                 />
              </Document>

                             {/* Fullscreen Page Indicator */}
               {isFullscreen && (
                 <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 pointer-events-none">
                   <div className="bg-black/70 text-white px-4 py-2 rounded-full text-sm font-medium">
                     {t('pdf_viewer.page_of', { current: currentPage, total: totalPages })}
                   </div>
                 </div>
               )}
            </div>

            {/* Subtle border overlay */}
          </div>

                     {/* Page Navigation Controls */}
           <div className={`flex flex-col sm:flex-row items-center justify-between p-4 space-y-3 sm:space-y-0 ${isFullscreen ? 'hidden' : 'bg-gray-50 border-t'}`}>
             <Button
               variant="outline"
               size="sm"
               onClick={handlePreviousPage}
               disabled={currentPage <= 1}
               className="flex items-center gap-2 w-full sm:w-auto justify-center"
             >
               <ChevronLeft className="w-4 h-4" />
               {t('pdf_viewer.previous')}
             </Button>

             <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
               <span className="text-sm text-gray-600">{t('pdf_viewer.page_of', { current: currentPage, total: totalPages })}</span>
             </div>

             <Button
               variant="outline"
               size="sm"
               onClick={handleNextPage}
               disabled={currentPage >= totalPages}
               className="flex items-center gap-2 w-full sm:w-auto justify-center"
             >
               {t('pdf_viewer.next')}
               <ChevronRight className="w-4 h-4" />
             </Button>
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
