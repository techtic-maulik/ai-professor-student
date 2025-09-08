import { apiClient } from "@/lib/api";

export interface DashboardOverview {
  total_modules: number;
  in_progress_modules: number;
  completed_modules: number;
  total_quiz_attempts: number;
  passed_quizzes: number;
  average_progress: number;
}

export interface RecentActivity {
  _id: string;
  student_id: string;
  module_id: {
    _id: string;
    title: string;
    subject: string;
  };
  status: string;
  started_at: string;
  progress_percentage: number;
  chapters_completed: number;
  total_chapters: number;
  module_quiz_completed: boolean;
  last_accessed_at: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

// NEW: Add enhanced interfaces
export interface AIConversationErrorsSummary {
  skill_gap: string;
  count: number;
  modules: string[];
  latest_occurrence: string;
}

export interface AIFeedbackItem {
  _id: string;
  module_title: string;
  overall_score: number | null;
  strengths: string[];
  areas_for_improvement: string[];
  suggestions: string[];
  created_at: string;
}

export interface ProfessorFeedbackItem {
  _id: string;
  module_id: string;
  module_title: string;
  rating: number | null;
  feedback: string;
  reviewer_role: string;
  created_at: string;
}

export interface RecentFeedbackPreview {
  ai_feedback: AIFeedbackItem[];
  professor_feedback: ProfessorFeedbackItem[];
}

export interface DashboardResponse {
  data: {
    overview: DashboardOverview;
    recent_activity: RecentActivity[];
    // NEW: Add enhanced fields (optional for backward compatibility)
    ai_conversation_errors_summary?: AIConversationErrorsSummary[];
    recent_feedback_preview?: RecentFeedbackPreview;
  };
}

export interface ChapterProgress {
  chapter_id: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  started_at?: string;
  completed_at?: string;
}

export interface ProgressResponse {
  message: string;
  data: ChapterProgress;
}

class ProgressService {
  async getDashboardData(schoolId: string, studentId: string) {
    const params = new URLSearchParams({
      school_id: schoolId,
      student_id: studentId,
    });

    return apiClient.get<DashboardResponse>(
      `/progress/dashboard?${params.toString()}`
    );
  }

  async startModule(moduleId: string) {
    try {
      const response = await apiClient.post<ProgressResponse>(
        `/progress/modules/start`,
        {
          module_id: moduleId,
        }
      );
      return response;
    } catch (error) {
      console.error("Error starting module:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to start module",
      };
    }
  }

  async startChapter(chapterId: string) {
    try {
      const response = await apiClient.post<ProgressResponse>(
        `/progress/chapters/start`,
        {
          chapter_id: chapterId,
        }
      );
      return response;
    } catch (error) {
      console.error("Error starting chapter:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to start chapter",
      };
    }
  }

  async completeChapter(chapterId: string) {
    try {
      const response = await apiClient.post<ProgressResponse>(
        `/progress/chapters/complete`,
        {
          chapter_id: chapterId,
        }
      );
      return response;
    } catch (error) {
      console.error("Error completing chapter:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to complete chapter",
      };
    }
  }

  async startQuiz(quizId: string) {
    try {
      console.log("Starting quiz:", quizId);

      const response = await apiClient.post<ProgressResponse>(
        `/progress/quiz/start`,
        {
          quiz_group_id: quizId,
        }
      );
      return response;
    } catch (error) {
      console.error("Error starting quiz:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to start quiz",
      };
    }
  }

  async startAnchor(anchorId: string) {
    try {
      const response = await apiClient.post<ProgressResponse>(
        `/anchor-tags/${anchorId}/start`,
        {}
      );
      return response;
    } catch (error) {
      console.error("Error starting quiz:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to start quiz",
      };
    }
  }

  async updateChapterProgress(
    chapterId: string,
    status: "IN_PROGRESS" | "COMPLETED"
  ) {
    try {
      const response = await apiClient.put<ProgressResponse>(
        `/progress/chapters/${chapterId}`,
        {
          status,
        }
      );
      return response;
    } catch (error) {
      console.error("Error updating chapter progress:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to update chapter progress",
      };
    }
  }

  async getChapterProgress(chapterId: string) {
    try {
      const response = await apiClient.get<ProgressResponse>(
        `/progress/chapters/${chapterId}`
      );
      return response;
    } catch (error) {
      console.error("Error fetching chapter progress:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch chapter progress",
      };
    }
  }
}

export const progressService = new ProgressService();
export default progressService;
