"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import { ClipboardList, Search, Filter, Loader2, X, TrendingUp, Clock, Target, Award, AlertTriangle, Check, ChevronsUpDown } from "lucide-react"
import {
  getAttemptedQuizGroups,
  getQuizAnalytics,
  QuizGroupAttempt,
  QuizAnalytics,
  QuizAnalyticsSummary,
  AttemptedQuizGroupsResponse,
  QuizAnalyticsResponse
} from "@/services/quiz.service"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { useTranslation } from "react-i18next"
import { useParams } from "next/navigation"
import { authService } from "@/services/auth.service"

export default function MyQuizzesPage() {
  const { t } = useTranslation()
  const params = useParams()
  const locale = params.locale as string
  const [quizGroups, setQuizGroups] = useState<QuizGroupAttempt[]>([])
  const [selectedQuizGroup, setSelectedQuizGroup] = useState<QuizGroupAttempt | null>(null)
  const [quizAnalytics, setQuizAnalytics] = useState<QuizAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState("")
  const [difficultyFilter, setDifficultyFilter] = useState("all")
  const [subjectFilter, setSubjectFilter] = useState("all")
  const [showFilters, setShowFilters] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const searchAbortControllerRef = useRef<AbortController | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  })

  const fetchQuizGroups = async (params: {
    page?: number;
    limit?: number;
    student_id?: string;
  } = {}, signal?: AbortSignal) => {
    try {
      setLoading(true)
      setError(null)

      const filterParams = {
        page: params.page || 1,
        limit: params.limit || 50,
        ...params,
      }

      const response = await getAttemptedQuizGroups(filterParams)

      if (response.success && response.data) {
        const data = response.data as AttemptedQuizGroupsResponse
        setQuizGroups(data.attempted_quiz_groups)
        setPagination({
          page: data.pagination.page,
          limit: data.pagination.limit,
          total: data.pagination.total,
          totalPages: data.pagination.totalPages,
          hasNext: data.pagination.hasNextPage,
          hasPrev: data.pagination.hasPrevPage,
        })
      } else {
        setError(response.error || "Failed to fetch quiz groups")
      }
    } catch (err) {
      setError("An error occurred while fetching quiz groups")
      console.error("Error fetching quiz groups:", err)
    } finally {
      setLoading(false)
    }
  }

  const fetchQuizAnalytics = async (quizGroupId: string) => {
    try {
      setAnalyticsLoading(true)
      const parsedUser = authService.getCurrentUser()

      const response = await getQuizAnalytics(quizGroupId, parsedUser.id)
      if (response.success && response.data) {
        setQuizAnalytics(response.data)
      } else {
        console.error("Failed to fetch quiz analytics:", response.error)
      }
    } catch (err) {
      console.error("Error fetching quiz analytics:", err)
    } finally {
      setAnalyticsLoading(false)
    }
  }

  useEffect(() => {
    fetchQuizGroups()
  }, [])

  useEffect(() => {
    if (selectedQuizGroup) {
      fetchQuizAnalytics(selectedQuizGroup._id)
    }
  }, [selectedQuizGroup])

  const handlePageChange = (newPage: number) => {
    fetchQuizGroups({ page: newPage })
  }

  const handleClearFilters = () => {
    setSearchTerm("")
    setDifficultyFilter("all")
    setSubjectFilter("all")
    setShowFilters(false)
    fetchQuizGroups()
  }

  const handleApplyFilters = () => {
    const filters: any = {}
    if (searchTerm) filters.search = searchTerm
    if (difficultyFilter !== "all") filters.difficulty = difficultyFilter
    if (subjectFilter !== "all") filters.subject = subjectFilter

    fetchQuizGroups(filters)
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case "beginner":
        return "bg-green-100 text-green-800"
      case "intermediate":
        return "bg-yellow-100 text-yellow-800"
      case "advanced":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">{t('my_quizzes.error_loading_quiz_data')}</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => fetchQuizGroups()}>{t('my_quizzes.try_again')}</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="px-2 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="mb-4 sm:mb-6 lg:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                <ClipboardList className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                {t('my_quizzes.my_quizzes')}
              </h1>
              <p className="text-sm sm:text-base text-gray-600">{t('my_quizzes.track_performance')}</p>
            </div>
          </div>
        </div>

                {/* Quiz Selection Dropdown */}
        <Card className="mb-4 sm:mb-6">
          <CardHeader className="p-3 sm:p-6">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <ClipboardList className="h-4 w-4 sm:h-5 sm:w-5" />
              {t('my_quizzes.select_quiz_analytics')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-6">
            {loading ? (
              <div className="flex items-center justify-center space-x-2 py-8">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                <span className="text-gray-600">{t('my_quizzes.loading_quiz_data')}</span>
              </div>
            ) : quizGroups.length === 0 ? (
              <div className="text-center py-8">
                <ClipboardList className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">{t('my_quizzes.no_quizzes_found')}</h3>
                <p className="text-gray-600">
                  {t('my_quizzes.start_learning_journey')}
                </p>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4">
                <div className="space-y-2 overflow-x-hidden">
                  <Label htmlFor="quiz-select" className="text-xs sm:text-sm font-medium">
                    {t('my_quizzes.choose_quiz_analytics')}
                  </Label>
                                                      <Popover open={dropdownOpen} onOpenChange={setDropdownOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={dropdownOpen}
                        className="w-full justify-between text-xs sm:text-sm"
                        size="sm"
                      >
                                                {selectedQuizGroup
                          ? `${selectedQuizGroup.module?.title || t('my_quizzes.unknown_module')}${selectedQuizGroup.chapter?.title ? ` - ${selectedQuizGroup.chapter.title}` : ''}`
                          : t('my_quizzes.select_quiz')
                        }
                        <ChevronsUpDown className="ml-2 h-3 w-3 sm:h-4 sm:w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder={t('my_quizzes.search_quizzes')} className="text-xs sm:text-sm" />
                        <CommandList>
                          <CommandEmpty>{t('my_quizzes.no_quiz_found')}</CommandEmpty>
                          <CommandGroup>
                            {quizGroups.map((quizGroup) => (
                              <CommandItem
                                key={quizGroup._id}
                                value={`${quizGroup.module?.title || t('my_quizzes.unknown_module')} ${quizGroup.chapter?.title || ''} ${quizGroup.quiz_group?.difficulty || 'UNKNOWN'}`}
                                onSelect={() => {
                                  setSelectedQuizGroup(quizGroup)
                                  setDropdownOpen(false)
                                }}
                                className="text-xs sm:text-sm"
                              >
                                <Check
                                  className={`mr-2 h-3 w-3 sm:h-4 sm:w-4 ${
                                    selectedQuizGroup?._id === quizGroup._id ? "opacity-100" : "opacity-0"
                                  }`}
                                />
                                <div className="flex flex-col">
                                                              <span className="font-medium text-xs sm:text-sm">
                              {quizGroup.module?.title || t('my_quizzes.unknown_module')}
                              {quizGroup.chapter?.title && ` - ${quizGroup.chapter.title}`}
                            </span>
                                  <span className="text-xs text-gray-500">
                                    {quizGroup.quiz_group?.difficulty || 'UNKNOWN'} • {quizGroup.total_attempts} {t('my_quizzes.attempts')} • {quizGroup.average_score?.toFixed(1) || '0.0'}% {t('my_quizzes.avg')}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

              </div>
            )}
          </CardContent>
        </Card>

        {/* Quiz Analytics */}
        {selectedQuizGroup && (
          <div className="mt-4 sm:mt-6 lg:mt-8">
            <Card>
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Award className="h-4 w-4 sm:h-5 sm:w-5" />
                  {t('my_quizzes.analytics_for')} {selectedQuizGroup.module?.title || t('my_quizzes.unknown_module')}
{selectedQuizGroup.chapter?.title ? ` - ${selectedQuizGroup.chapter.title}` : ''}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 sm:p-6">
                {analyticsLoading ? (
                  <div className="flex items-center justify-center space-x-2 py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                    <span className="text-gray-600">{t('my_quizzes.loading_analytics')}</span>
                  </div>
                                  ) : quizAnalytics ? (
                    <div className="space-y-4 sm:space-y-6">
                      {/* Attempt Summary */}
                      <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                        <h4 className="font-semibold text-blue-800 mb-2 sm:mb-3 text-sm sm:text-base">{t('my_quizzes.attempt_summary')}</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
                          <div className="text-center">
                            <div className="text-lg sm:text-2xl font-bold text-blue-600">{quizAnalytics.summary.total_attempts || 0}</div>
                            <div className="text-xs text-gray-600">{t('my_quizzes.total_attempts')}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg sm:text-2xl font-bold text-green-600">{quizAnalytics.summary.total_passed || 0}</div>
                            <div className="text-xs text-gray-600">{t('my_quizzes.passed')}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg sm:text-2xl font-bold text-red-600">{quizAnalytics.summary.total_failed || 0}</div>
                            <div className="text-xs text-gray-600">{t('my_quizzes.failed')}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg sm:text-2xl font-bold text-purple-600">{quizAnalytics.summary.pass_rate?.toFixed(1) || '0.0'}%</div>
                            <div className="text-xs text-gray-600">{t('my_quizzes.pass_rate')}</div>
                          </div>
                        </div>
                      </div>

                      {/* All Attempts */}
                      <div className="space-y-3 sm:space-y-4">
                        <h4 className="font-semibold text-gray-800 text-sm sm:text-base">{t('my_quizzes.all_attempts')}</h4>
                        {quizAnalytics.attempts?.map((attempt, index) => (
                          <Card key={attempt._id} className="border-l-4 border-l-blue-500">
                            <CardHeader className="p-3 sm:p-6">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                                <div>
                                  <h5 className="font-medium text-sm sm:text-base">{t('my_quizzes.attempt')} #{attempt.attempt_number}</h5>
                                  <p className="text-xs sm:text-sm text-gray-600">
                                  {new Date(attempt.started_at).toLocaleString(undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true // or false for 24-hour format
  })}
                                  </p>
                                </div>
                                                                 <div className="flex items-center gap-2">
                                   <Badge variant={attempt.is_passed ? "secondary" : "destructive"} className={`text-xs ${attempt.is_passed ? "bg-green-100 text-green-800 hover:bg-green-200" : ""}`}>
                                     {attempt.is_passed ? t('my_quizzes.passed') : t('my_quizzes.failed')}
                                   </Badge>
                                  <div className="text-right">
                                    <div className="text-base sm:text-lg font-bold text-blue-600">{attempt.score_percentage}%</div>
                                    <div className="text-xs text-gray-600">{t('my_quizzes.score')}</div>
                                  </div>
                                </div>
                              </div>
                            </CardHeader>
                                                         <CardContent className="p-3 sm:p-6">


                               {/* Question Breakdown for this attempt */}
                               <div className="border-t pt-3 sm:pt-4">
                                 <h6 className="font-medium text-gray-800 mb-2 sm:mb-3 text-sm sm:text-base">{t('my_quizzes.question_breakdown')}</h6>
                                 <div className="space-y-2 sm:space-y-3">
                                   {attempt.question_breakdown?.map((question: any, qIndex: number) => (
                                     <div key={question.quiz_id} className="bg-gray-50 p-2 sm:p-3 rounded border">
                                       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                                         <span className="text-xs sm:text-sm font-medium">{t('my_quizzes.question')} {qIndex + 1}: {question.question}</span>
                                         <Badge variant={question.is_correct ? "secondary" : "destructive"} className={`text-xs ${question.is_correct ? "bg-green-100 text-green-800 hover:bg-green-200" : "bg-red-100 text-red-800 hover:bg-red-200"}`}>
                                           {question.is_correct ? t('my_quizzes.correct') : t('my_quizzes.incorrect')}
                                         </Badge>
                                       </div>
                                       <div className="mt-2 p-2 bg-white rounded">
                                         <p className="text-xs text-gray-600 mb-1">{t('my_quizzes.your_answer')}:</p>
                                         <p className="text-xs sm:text-sm text-gray-800">{question.selected_answers?.join(', ') || 'None'}</p>
                                       </div>
                                     </div>
                                   ))}
                                 </div>
                               </div>
                             </CardContent>
                          </Card>
                        ))}
                      </div>



                  </div>
                ) : (
                  <div className="text-center py-8">
                    <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">{t('my_quizzes.no_analytics_available')}</h3>
                    <p className="text-gray-600">{t('my_quizzes.analytics_not_available')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
