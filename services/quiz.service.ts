import { apiClient } from "@/lib/api";

export interface QuizGroupAttempt {
  _id: string;
  quiz_group: {
    _id: string;
    subject: string;
    description: string;
    difficulty: string;
    category: string;
  };
  module: {
    _id: string;
    title: string;
    subject: string;
  };
  chapter: {
    _id: string;
    title: string;
  };
  total_attempts: number;
  average_score: number;
  pass_rate: number;
  best_score: number;
  worst_score: number;
  total_passed: number;
  last_attempt_date: string;
  first_attempt_date: string;
}

export interface QuizAttempt {
  _id: string;
  started_at: string;
  score_percentage: number;
  time_taken_seconds: number;
  is_passed: boolean;
  attempt_number: number;
  answers: Array<{
    quiz_id: string;
    selected_answers: string[];
    time_spent_seconds: number;
    _id: string;
  }>;
  completed_at: string;
  quiz_group: {
    _id: string;
    subject: string;
    description: string;
    difficulty: string;
  };
  module: {
    _id: string;
    title: string;
    subject: string;
    description: string;
    category: string;
    duration: number;
    difficulty: string;
    tags: string[];
    thumbnail: string;
    created_by: string;
    created_by_role: string;
    published: boolean;
    published_at: string;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
    __v: number;
  };
  chapter: {
    _id: string;
    module_id: string;
    title: string;
    description: string;
    created_by: string;
    created_by_role: string;
    sequence: number;
    duration: number;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
    __v: number;
  };
  question_breakdown: Array<{
    quiz_id: string;
    question: string;
    sequence: number;
    selected_answers: string[];
    correct_answers: string[];
    is_correct: boolean;
    time_spent_seconds: number;
  }>;
}

export interface QuizAnalyticsSummary {
  total_attempts: number;
  average_score: number;
  pass_rate: number;
  total_passed: number;
  total_failed: number;
  average_time_taken: number;
  best_score: number;
  worst_score: number;
}

export interface QuizAnalytics {
  attempts: QuizAttempt[];
  summary: QuizAnalyticsSummary;
}

export interface AttemptedQuizGroupsResponse {
  attempted_quiz_groups: QuizGroupAttempt[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  summary: {
    total_quiz_groups_attempted: number;
    total_attempts: number;
    average_pass_rate: number;
  };
  student_info: {
    student_id: string;
    accessed_by: string;
    accessed_by_id: string;
  };
}

export interface QuizAnalyticsResponse {
  attempts: QuizAttempt[];
  summary: QuizAnalyticsSummary;
}

export async function getQuizGroupByChapter(chapterId: string) {
  return apiClient.get(`/quiz/chapters/${chapterId}/groups`);
}

export async function getQuizGroupByModule(moduleId: string) {
  return apiClient.get(`/quiz/modules/${moduleId}/groups`);
}

export async function getQuizGroupById(quizGroupId: string) {
  return apiClient.get(`/quiz/groups/${quizGroupId}`);
}

export async function getAttemptedQuizGroups(params: {
  page?: number;
  limit?: number;
  student_id?: string;
}) {
  try {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.student_id) queryParams.append('student_id', params.student_id);

    const response = await apiClient.get(`/quiz/student/attempted-groups?${queryParams.toString()}`);
    return response;
  } catch (error) {
    console.error("Error fetching attempted quiz groups:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch attempted quiz groups",
    };
  }
}

export async function getQuizAnalytics(quizGroupId: string, student_id: string) {
  try {
    const response = await apiClient.get(`/quiz/student/analytics?quiz_group_id=${quizGroupId}`);
    return response;
  } catch (error) {
    console.error("Error fetching quiz analytics:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch quiz analytics",
    };
  }
}

export async function submitQuiz(quizGroupId: string, answers: Array<{
  quiz_id: string
  selected_answers: string[]
}>, totalTimeTakenMinutes: number) {
  try {
    const response = await apiClient.post(`/progress/quiz/submit`, {
      quiz_group_id: quizGroupId,
      answers,
      total_time_taken_minutes: totalTimeTakenMinutes
    })
    return response
  } catch (error) {
    console.error("Error submitting quiz:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to submit quiz",
    }
  }
}

export async function submitAnchor(anchorId: string, quizGroupId: string, answers: Array<{
  quiz_id: string
  selected_answers: string[]
}>, totalTimeTakenMinutes: number) {
  try {
    const response = await apiClient.post(`/anchor-tags/${anchorId}/submit`, {
      quiz_group_id: quizGroupId,
      answers,
      total_time_taken_minutes: totalTimeTakenMinutes
    })
    return response
  } catch (error) {
    console.error("Error submitting quiz:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to submit quiz",
    }
  }
}
