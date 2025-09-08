import { apiClient } from "@/lib/api"

export interface Module {
  _id: string
  title: string
  subject: string
  description: string
  category: string
  duration: number
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
  created_by: string
  created_by_role: string
  deleted_at: string | null
  created_at: string
  updated_at: string
  thumbnail: string
  tags: string[]
  published?: boolean
  published_at?: string
  __v?: number
  progress?: {
    _id?: string
    student_id?: string
    module_id?: string
    status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED"
    started_at?: string
    progress_percentage: number
    chapters_completed: number
    total_chapters: number
    module_quiz_completed: boolean
    last_accessed_at?: string
    created_at?: string
    updated_at?: string
    __v?: number
  }
  created_by_user?: {
    _id: string
    email: string
    first_name: string
    last_name: string
  }
}

export interface Chapter {
  _id: string
  module_id: string
  title: string
  description: string
  created_by: string
  created_by_role: string
  sequence: number
  created_at: string
  updated_at: string
  hasVideo: boolean
  hasPpt: boolean
  hasPdf: boolean
  hasQuiz: boolean
  bibliography_count: number
  quiz_count: number
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED"
  chapter_quiz_completed: boolean
  quiz_attempt_count: number
  needs_quiz_retake: boolean
  is_locked: boolean
  locked_reason?: string
  previous_chapter_id?: string | null
  next_chapter_id?: string | null
  created_by_user: {
    _id: string
    email: string
    first_name: string
    last_name: string
  }
}

export interface Bibliography {
  _id: string
  module_id: string
  chapter_id: string
  title: string
  description: string
  type: "PDF" | "VIDEO" | "POWERPOINT"
  mime_type: string
  path: string
  duration: number
  sequence: number
  created_by: string
  created_by_role: string
  created_at: string
  updated_at: string
  created_by_user: {
    _id: string
    email: string
    first_name: string
  }
  anchor_points?: Array<{
    _id: string
    title: string
    description: string
    content_type: string
    content_reference: string
    timestamp_seconds?: number
    page_number?: number
    slide_number?: number
    quiz_group: {
      _id: string
      subject: string
      difficulty: string
      category: string
      quizzes: Array<{
        _id: string
        question: string
        type: string
        options: string[]
        answer: any[]
        sequence: number
      }>
    }
  }>
}

export interface BibliographyResponse {
  message: string
  data: Bibliography[]
  pagination_data: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

export interface ChapterResponse {
  message: string
  data: Chapter
}

export interface ModulesResponse {
  message: string
  data: Module[]
  pagination_data: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

class ModuleService {
  async getAllModules(params: Record<string, any>, signal?: AbortSignal) {
    // Build query string from params
    const query = new URLSearchParams(params).toString();
    try {
      const response = await apiClient.get<ModulesResponse>(`/modules?${query}`, signal)
      return response
    } catch (error) {
      console.error("Error fetching modules:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch modules",
      }
    }
  }

  async getModuleById(moduleId: string, signal?: AbortSignal) {
    return apiClient.get(`/modules/${moduleId}`, signal)
  }

  async getChapters(params: Record<string, any>, signal?: AbortSignal) {
    const query = new URLSearchParams(params).toString();
    return apiClient.get(`/chapters?${query}`, signal)
  }

  async getChapterById(chapterId: string, signal?: AbortSignal) {
    return apiClient.get<ChapterResponse>(`/chapters/${chapterId}`, signal)
  }

  async getBibliography(chapterId: string, moduleId?: string, signal?: AbortSignal) {
    const params = new URLSearchParams({
      page: "1",
      limit: "10",
      chapter_id: chapterId,
      ...(moduleId && { module_id: moduleId })
    })

    return apiClient.get<BibliographyResponse>(`/bibliography?${params.toString()}`, signal)
  }
}

export const moduleService = new ModuleService()
export default moduleService
