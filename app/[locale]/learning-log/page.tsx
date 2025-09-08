"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { BookOpen, Plus, Calendar, Tag, Search, Edit, Trash2, Star, Loader2, X, Filter, Play, MessageSquare } from "lucide-react"
import { learningLogService, LearningLog, LearningLogParams } from "@/services/learning-log.service"
import Link from "next/link"
import { useTranslation } from "react-i18next"
import { useParams } from "next/navigation"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

export default function LearningLogPage() {
  const { t } = useTranslation()
  const params = useParams()
  const locale = params.locale as string
  const [learningLogs, setLearningLogs] = useState<LearningLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [moduleTitle, setModuleTitle] = useState("")
  const [skillGap, setSkillGap] = useState("all")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [availableSkillGaps, setAvailableSkillGaps] = useState<string[]>([])
  const [loadingSkillGaps, setLoadingSkillGaps] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [dateError, setDateError] = useState("")
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const searchAbortControllerRef = useRef<AbortController | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  })

  // New entry form state
  const [newEntry, setNewEntry] = useState({
    title: "",
    content: "",
    module: "",
    tags: "",
    keyLearnings: "",
    questions: "",
  })



        const fetchLearningLogs = async (params: LearningLogParams = {}, signal?: AbortSignal) => {
    try {
      setLoading(true)
      setError(null)

      const filterParams = {
        page: params.page || 1,
        limit: params.limit || 10,
        ...(moduleTitle && params.module_title === undefined && { module_title: moduleTitle }),
        ...(skillGap && skillGap !== "all" && params.skill_gap === undefined && { skill_gap: skillGap }),
        ...(startDate && params.start_date === undefined && { start_date: startDate }),
        ...(endDate && params.end_date === undefined && { end_date: endDate }),
        ...params,
      }

      const response = await learningLogService.getLearningLogs(filterParams, signal)

      if (response.success && response.data) {
        setLearningLogs(response.data.data)
        setPagination(response.data.pagination_data)
        console.log('Pagination data:', response.data.pagination_data)
      } else {
        setError(response.error || "Failed to fetch learning logs")
      }
    } catch (err) {
      setError("An error occurred while fetching learning logs")
      console.error("Error fetching learning logs:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLearningLogs({ page: 1, limit: 10 })
    fetchSkillGaps()
  }, [])



  const handleAddEntry = () => {
    // This would be implemented to create a new learning log
    console.log("Add entry functionality would be implemented here")
  }

  const handlePageChange = (newPage: number) => {
    fetchLearningLogs({ page: newPage })
  }

  const handleClearFilters = () => {
    // Cancel any pending search
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    if (searchAbortControllerRef.current) {
      searchAbortControllerRef.current.abort()
    }

    setModuleTitle("")
    setSkillGap("all")
    setStartDate("")
    setEndDate("")
    setDateError("")

    // Call fetchLearningLogs with explicit cleared parameters to ensure no old data is sent
    fetchLearningLogs({
      page: 1,
      limit: 10,
      module_title: undefined,
      skill_gap: undefined,
      start_date: undefined,
      end_date: undefined
    })
  }

  const validateDates = () => {
    if (startDate && endDate) {
      const start = new Date(startDate)
      const end = new Date(endDate)

      if (start > end) {
        setDateError(t('learning_log.validation.start_date_greater_than_end'))
        return false
      }
    }
    setDateError("")
    return true
  }

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setStartDate(e.target.value)
    if (endDate && e.target.value > endDate) {
      setDateError(t('learning_log.validation.start_date_greater_than_end'))
    } else {
      setDateError("")
    }
  }

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEndDate(e.target.value)
    if (startDate && startDate > e.target.value) {
      setDateError(t('learning_log.validation.end_date_less_than_start'))
    } else {
      setDateError("")
    }
  }

  const handleApplyFilters = () => {
    if (!validateDates()) {
      return
    }
    fetchLearningLogs({ page: 1, limit: 10 })
  }

  const debouncedSearch = useCallback((searchTerm: string) => {
    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Cancel previous request
    if (searchAbortControllerRef.current) {
      searchAbortControllerRef.current.abort()
    }

    // Create new abort controller
    searchAbortControllerRef.current = new AbortController()

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      setSearchLoading(true)
      fetchLearningLogs({ page: 1, limit: 10 }, searchAbortControllerRef.current?.signal)
        .finally(() => {
          setSearchLoading(false)
        })
    }, 500) // 500ms delay
  }, [moduleTitle, skillGap, startDate, endDate])

  const fetchSkillGaps = async () => {
    try {
      setLoadingSkillGaps(true)
      const response = await learningLogService.getSkillGaps()

      if (response.success && response.data) {
        // Extract skill_gap names from the array of objects
        const skillGapNames = response.data.map(item => item.skill_gap)
        setAvailableSkillGaps(skillGapNames)
      } else {
        console.error('Failed to fetch skill gaps:', response.error)
        // Fallback to local skill gaps
        setAvailableSkillGaps([])
      }
    } catch (error) {
      console.error('Error fetching skill gaps:', error)
      // Fallback to local skill gaps
      setAvailableSkillGaps([])
    } finally {
      setLoadingSkillGaps(false)
    }
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading learning logs</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => fetchLearningLogs()}>Try Again</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <MessageSquare className="h-8 w-8 text-blue-600" />
                {t('learning_log.learning_log')}
              </h1>
              <p className="text-gray-600">{t('learning_log.track_learning_journey')}</p>
            </div>

          </div>
        </div>

                {/* Main Search */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder={t('learning_log.search_by_module')}
                  value={moduleTitle}
                  onChange={(e) => {
                    setModuleTitle(e.target.value)
                    debouncedSearch(e.target.value)
                  }}
                  className="pl-10"
                />
                {searchLoading && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="w-4 h-4" />
                {t('learning_log.filters')}
              </Button>
            </div>

                        {/* Advanced Filters */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">



                  {/* Skill Gap Filter */}
                  <div className="space-y-2">
                    <Label htmlFor="skill-gap" className="text-sm font-medium">
                      {t('learning_log.skill_gap')}
                    </Label>
                    <Select value={skillGap} onValueChange={setSkillGap}>
                      <SelectTrigger>
                        <SelectValue placeholder={t('learning_log.select_skill_gap')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t('learning_log.all_skill_gaps')}</SelectItem>
                        {loadingSkillGaps ? (
                          <SelectItem value="loading" disabled>
                            {t('learning_log.loading')}
                          </SelectItem>
                        ) : (
                          availableSkillGaps.map((gap) => (
                            <SelectItem key={gap} value={gap}>
                              {gap}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Start Date Filter */}
                  <div className="space-y-2">
                    <Label htmlFor="start-date" className="text-sm font-medium">
                      {t('learning_log.start_date')}
                    </Label>
                    <Input
                      id="start-date"
                      type="date"
                      placeholder={t('learning_log.filter_by_start_date')}
                      value={startDate}
                      onChange={handleStartDateChange}
                      className={dateError ? "border-red-500" : ""}
                    />
                  </div>

                  {/* End Date Filter */}
                  <div className="space-y-2">
                    <Label htmlFor="end-date" className="text-sm font-medium">
                      {t('learning_log.end_date')}
                    </Label>
                    <Input
                      id="end-date"
                      type="date"
                      placeholder={t('learning_log.filter_by_end_date')}
                      value={endDate}
                      onChange={handleEndDateChange}
                      className={dateError ? "border-red-500" : ""}
                    />
                  </div>

                  {/* Date Error Display */}
                  {dateError && (
                    <div className="col-span-full">
                      <p className="text-sm text-red-600 mt-1">{dateError}</p>
                    </div>
                  )}


                </div>

                                 {/* Filter Actions */}
                 <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-6 pt-4 border-t border-gray-200">
                   <div className="flex items-center gap-2">
                     <Button
                       variant="outline"
                       size="sm"
                       onClick={handleApplyFilters}
                       disabled={!!dateError}
                       className="flex items-center gap-2"
                     >
                       {t('learning_log.apply_filters')}
                     </Button>
                     <Button
                       variant="ghost"
                       size="sm"
                       onClick={handleClearFilters}
                       className="flex items-center gap-2"
                     >
                       <X className="w-4 h-4" />
                       {t('learning_log.clear_all')}
                     </Button>
                   </div>

                   <div className="text-sm text-gray-600">
                     {pagination && pagination.total > 0 && (
                       <span>
                         {t('learning_log.total_entries', { count: pagination.total })}
                       </span>
                     )}
                   </div>
                 </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Learning Entries */}
        <div className="space-y-6">
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <div className="flex items-center justify-center space-x-2">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  <span className="text-gray-600">{t('learning_log.loading_learning_logs')}</span>
                </div>
              </CardContent>
            </Card>
          ) : learningLogs.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">{t('learning_log.no_entries_found')}</h3>
                <p className="text-gray-600 mb-4">
                  {learningLogs.length === 0
                    ? t('learning_log.start_learning_journey')
                    : t('learning_log.try_adjusting_filters')}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {learningLogs.map((log) => (
                <Card key={log._id} className="hover:shadow-md transition-shadow">
                                                         <CardHeader>
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <CardTitle className="text-lg sm:text-xl"><Link href={`/${locale}/modules/${log.module._id}`}>{log.module.title}</Link></CardTitle>
                          </div>
                          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 text-sm text-gray-600">
                            <span className="flex items-center space-x-1">
                              <Calendar className="w-4 h-4" />
                              <span className="text-xs sm:text-sm">
                                {new Date(log.created_at).toLocaleString(undefined, {
                                  year: 'numeric',
                                  month: '2-digit',
                                  day: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                })}
                              </span>
                            </span>
                            <span className="flex items-center space-x-1">
                              <Star className="w-4 h-4" />
                              <span className="text-xs sm:text-sm">{log.rating.overall_score}/10</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                                                         <CardContent>
                      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                                                 {/* Performance Ratings - Responsive Grid */}
                         <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 w-full lg:w-auto">
                           <div className="text-center p-2 bg-blue-50 rounded-lg">
                             <div className="text-lg sm:text-xl font-bold text-blue-600">{log.rating.overall_score}/10</div>
                             <div className="text-xs text-gray-600">{t('learning_log.overall')}</div>
                           </div>
                           <div className="text-center p-2 bg-green-50 rounded-lg">
                             <div className="text-lg sm:text-xl font-bold text-green-600">{log.rating.communication_score}/10</div>
                             <div className="text-xs text-gray-600">{t('learning_log.communication')}</div>
                           </div>
                           <div className="text-center p-2 bg-purple-50 rounded-lg">
                             <div className="text-lg sm:text-xl font-bold text-purple-600">{log.rating.professionalism_score}/10</div>
                             <div className="text-xs text-gray-600">{t('learning_log.professionalism')}</div>
                           </div>
                         </div>

                        {/* Skill Gaps - Responsive Layout */}
                        <div className="flex items-center gap-2 w-full lg:w-auto">
                          <span className="text-xs font-medium text-orange-700">🎯</span>
                          <div className="flex flex-wrap gap-1 flex-1 lg:flex-none lg:max-w-xs">
                            {log.skill_gaps.slice(0, 3).map((gap, index) => (
                              <Badge key={index} variant="secondary" className="text-xs bg-orange-100 text-orange-800">
                                {gap}
                              </Badge>
                            ))}
                            {log.skill_gaps.length > 3 && (
                              <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800">
                                +{log.skill_gaps.length - 3}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Action Button - Responsive */}
                        <div className="flex gap-2 w-full lg:w-auto">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="flex-1 lg:flex-none"
                          >
                            <Link href={`/${locale}/modules/${log.module._id}/ai-practice/${log.session._id}`}>
                              <Play className="w-4 h-4 mr-1" />
                              <span className="hidden sm:inline">{t('learning_log.view_ai_session')}</span>
                              <span className="sm:hidden">{t('learning_log.ai_session')}</span>
                            </Link>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="flex-1 lg:flex-none"
                          >
                            <Link href={`/${locale}/learning-log/${log._id}`}>
                              <span className="hidden sm:inline">{t('learning_log.view_details')}</span>
                              <span className="sm:hidden">{t('learning_log.details')}</span>
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                </Card>
              ))}

              {/* Pagination */}
              {pagination && (
                <div className="space-y-4">

                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => handlePageChange(pagination.page - 1)}
                          className={!pagination.hasPrev ? "pointer-events-none opacity-50" : "cursor-pointer"}
                        />
                      </PaginationItem>

                      {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                        const pageNum = i + 1
                        return (
                          <PaginationItem key={pageNum}>
                            <PaginationLink
                              onClick={() => handlePageChange(pageNum)}
                              isActive={pageNum === pagination.page}
                              className={pageNum === pagination.page ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            >
                              {pageNum}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      })}

                      {pagination.totalPages > 5 && (
                        <>
                          <PaginationItem>
                            <PaginationEllipsis />
                          </PaginationItem>
                          <PaginationItem>
                            <PaginationLink
                              onClick={() => handlePageChange(pagination.totalPages)}
                              isActive={pagination.totalPages === pagination.page}
                              className={pagination.totalPages === pagination.page ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            >
                              {pagination.totalPages}
                            </PaginationLink>
                          </PaginationItem>
                        </>
                      )}

                      <PaginationItem>
                        <PaginationNext
                          onClick={() => handlePageChange(pagination.page + 1)}
                          className={!pagination.hasNext ? "pointer-events-none opacity-50" : "cursor-pointer"}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
