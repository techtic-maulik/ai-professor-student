import { apiClient } from "@/lib/api"

export interface Student {
  _id: string
  first_name: string
  last_name: string
  email: string
  student_code: string
  profile_pic: string
  created_at: string
}

export interface Module {
  _id: string
  title: string
  subject: string
  description: string
  category: string
  duration: number
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
  tags: string[]
  thumbnail: string
  created_at: string
}

export interface Session {
  _id: string
  session_title: string
  session_description: string
  status: "ACTIVE" | "INACTIVE" | "COMPLETED"
  started_at: string
  ended_at: string
  total_messages: number
  student_messages: number
  ai_messages: number
  scenario: string
  session_metadata: {
    difficulty: string
    focus: string
  }
  created_at: string
}

export interface Rating {
  overall_score: number
  communication_score: number
  clinical_score: number
  professionalism_score: number
}

export interface LearningLog {
  _id: string
  session_id: string
  module_id: string
  student_id: string
  feedback_type: string
  rating: Rating
  keywords_for_learning: string[]
  suggestions: string[]
  missed_opportunities: string[]
  areas_for_improvement: string[]
  strengths: string[]
  skill_gaps: string[]
  deleted_at: string | null
  created_at: string
  updated_at: string
  __v: number
  session: Session
  module: Module
  student: Student
  all_skill_gap_counts: Array<{
    _id: string
    count: number
  }>
  recent_feedback: LearningLog[]
  status: string
  frequency: number
  user_review: any[]
  can_review: boolean
}

export interface LearningLogsResponse {
  data: LearningLog[]
  pagination_data: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

export interface LearningLogParams {
  page?: number
  limit?: number
  student_id?: string
  module_id?: string
  session_id?: string
  primary_skill_gap?: string
  module_title?: string
  skill_gap?: string
  start_date?: string
  end_date?: string
  sort_by?: string
  sort_order?: "asc" | "desc"
}

export interface ModuleFeedback {
  module_id: string
  module_title: string
  total_feedback_count: number
  average_rating: number
  feedback_list: Array<{
    _id: string
    ai_feedback_id: string
    rating: number
    feedback: string
    reviewer_info: {
      first_name: string
      last_name: string
      email: string
      profile_pic: string
      role: string
    }
    created_at: string
    updated_at: string
  }>
}

class LearningLogService {
  async getLearningLogs(params: LearningLogParams = {}, signal?: AbortSignal) {
    try {
      // Build query string from params
      const queryParams = new URLSearchParams()

      if (params.page !== undefined) queryParams.append("page", params.page.toString())
      if (params.limit !== undefined) queryParams.append("limit", params.limit.toString())
      if (params.student_id) queryParams.append("student_id", params.student_id)
      if (params.module_id) queryParams.append("module_id", params.module_id)
      if (params.session_id) queryParams.append("session_id", params.session_id)
      if (params.primary_skill_gap) queryParams.append("primary_skill_gap", params.primary_skill_gap)
      if (params.module_title) queryParams.append("text", params.module_title)
      if (params.skill_gap) queryParams.append("skill_gap", params.skill_gap)
      if (params.start_date) queryParams.append("start_date", params.start_date)
      if (params.end_date) queryParams.append("end_date", params.end_date)
      if (params.sort_by) queryParams.append("sort_by", params.sort_by)
      if (params.sort_order) queryParams.append("sort_order", params.sort_order)

      const query = queryParams.toString()
      const response = await apiClient.get<LearningLogsResponse>(`/learning-logs?${query}`, signal)
      return response
    } catch (error) {
      console.error("Error fetching learning logs:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch learning logs",
      }
    }
  }

  async getLearningLogById(logId: string, signal?: AbortSignal) {
    try {
      const response = await apiClient.get<LearningLog>(`/learning-logs/${logId}`, signal)
      return response
    } catch (error) {
      console.error("Error fetching learning log:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch learning log",
      }
    }
  }

  async createLearningLog(data: Partial<LearningLog>, signal?: AbortSignal) {
    try {
      const response = await apiClient.post<{ data: LearningLog }>("/learning-logs", data)
      return response
    } catch (error) {
      console.error("Error creating learning log:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to create learning log",
      }
    }
  }

  async updateLearningLog(logId: string, data: Partial<LearningLog>, signal?: AbortSignal) {
    try {
      const response = await apiClient.put<{ data: LearningLog }>(`/learning-logs/${logId}`, data)
      return response
    } catch (error) {
      console.error("Error updating learning log:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update learning log",
      }
    }
  }

  async deleteLearningLog(logId: string, signal?: AbortSignal) {
    try {
      const response = await apiClient.delete<{ message: string }>(`/learning-logs/${logId}`)
      return response
    } catch (error) {
      console.error("Error deleting learning log:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete learning log",
      }
    }
  }

  async getSkillGaps(signal?: AbortSignal) {
    try {
      const response = await apiClient.get<Array<{
        skill_gap: string
        count: number
      }>>("/learning-logs/stats/skill-gaps", signal)
      return response
    } catch (error) {
      console.error("Error fetching skill gaps:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch skill gaps",
      }
    }
  }

  async getModuleFeedback(moduleId: string, signal?: AbortSignal) {
    try {
      const response = await apiClient.get<ModuleFeedback>(`/learning-logs/module/${moduleId}/feedback`, signal)
      return response
    } catch (error) {
      console.error("Error fetching module feedback:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch module feedback",
      }
    }
  }
}

export const learningLogService = new LearningLogService()
export default learningLogService
