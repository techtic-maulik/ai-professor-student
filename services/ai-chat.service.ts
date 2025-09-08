import { apiClient } from "@/lib/api"

export interface AIChatSession {
  session_id: string
  module_id: string
  student_id: string
  sender: string
  message_type: string
  content: string
  attachments: any[]
  message_metadata: {
    context: any
    conversation_started: boolean
  }
  is_error: boolean
  error_message: string | null
  deleted_at: string | null
  conversation_started: boolean
  _id: string
  created_at: string
  updated_at: string
  __v: number
}

export interface AIChatMessage {
  message: string
  agent_type: string
  metadata: {
    user_message: string
  }
}

export interface CreateSessionRequest {
  module_id: string
}

export interface SendMessageRequest {
  session_id: string
  module_id: string
  message_type: string
  content: string
}

export interface CompleteSessionRequest {
  message: string
}

export interface FeedbackRequest {
  session_id: string
  module_id: string
}

export interface FeedbackResponse {
  session_id: string
  module_id: string
  student_id: string
  feedback_type: string
  rating: {
    overall_score: number
    communication_score: number
    clinical_score: number
    professionalism_score: number
  }
  keywords_for_learning: string[]
  suggestions: string[]
  missed_opportunities: string[]
  areas_for_improvement: string[]
  strengths: string[]
  skill_gaps: string[]
  deleted_at: string | null
  _id: string
  created_at: string
  updated_at: string
  __v: number
}

export interface SessionListItem {
  _id: string
  module_id: string
  student_id: string
  created_by: string
  created_by_role: string
  status: string
  started_at: string
  ended_at: string | null
  total_messages: number
  student_messages: number
  ai_messages: number
  session_title: string
  session_description: string
  session_metadata: any
  scenario: string
  deleted_at: string | null
  created_at: string
  updated_at: string
  __v: number
  module?: {
    _id: string
    title: string
    subject: string
    description: string
  }
  student?: {
    _id: string
    first_name: string
    last_name: string
    email: string
  }
}

export interface SessionsResponse {
  data: SessionListItem[]
  pagination_data: {
    page: string
    limit: string
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

export interface SessionMessage {
  _id: string
  session_id: string
  module_id: string
  student_id: string
  sender: "AI_PATIENT" | "STUDENT" | "AI_SUPERVISOR" | "AI_PROFESSOR"
  message_type: string
  content: string
  attachments: any[]
  message_metadata: any
  is_error: boolean
  error_message: string | null
  deleted_at: string | null
  conversation_started: boolean
  created_at: string
  updated_at: string
  __v: number
}

export interface SupervisorFeedback {
  _id: string
  session_id: string
  module_id: string
  student_id: string
  feedback_type: string
  rating: {
    overall_score: number
    communication_score: number
    clinical_score: number
    professionalism_score: number
  }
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
}

export interface ProfessorResource {
  _id: string
  session_id: string
  module_id: string
  student_id: string
  resource_type: string
  title: string
  description: string
  url: string
  created_at: string
  updated_at: string
  __v: number
}

export interface ResourcesResponse {
  session_id: string
  module_id: string
  student_id: string
  resources: ProfessorResource[]
  recommendations: string
  total_found: number
  knowledge_available: boolean
  supervisor_feedback_id: string
  deleted_at: string | null
  _id: string
  created_at: string
  updated_at: string
  __v: number
}

export interface ProfessorResourcesResponse {
  professor_resources: ResourcesResponse[]
}

export interface SessionDetails {
  _id: string
  module_id: string
  student_id: string
  created_by: string
  created_by_role: string
  status: string
  started_at: string
  ended_at: string | null
  total_messages: number
  student_messages: number
  ai_messages: number
  session_title: string
  session_description: string
  session_metadata: any
  scenario: string
  deleted_at: string | null
  created_at: string
  updated_at: string
  __v: number
}

// New unified activity types
export enum SessionActivityType {
  MESSAGE = 'message',
  FEEDBACK = 'feedback',
  RESOURCE = 'resource',
}

export interface SessionActivity {
  type: SessionActivityType;
  created_at: string;
  data: SessionMessage | SupervisorFeedback | ResourcesResponse;
}

// Updated response structure
export interface CompleteSessionResponse {
  activities: SessionActivity[];
  sessionDetails: SessionDetails;
  total_count: number;
  messages_count: number;
  feedback_count: number;
  resources_count: number;
}

// Legacy response structure (for backwards compatibility)
export interface LegacyCompleteSessionResponse {
  messages: SessionMessage[]
  supervisor_feedback: SupervisorFeedback[]
  professor_resources: ProfessorResource[]
  sessionDetails: SessionDetails
}

class AIChatService {
  async createSession(data: CreateSessionRequest): Promise<AIChatSession> {
    const response = await apiClient.post("/ai-chat/sessions", data)
    return response.data
  }

  async sendMessage(data: SendMessageRequest): Promise<AIChatMessage> {
    const response = await apiClient.post("/ai-chat/messages", data)
    return response.data
  }

  async completeSession(sessionId: string, data: CompleteSessionRequest): Promise<any> {
    const response = await apiClient.put(`/ai-chat/sessions/${sessionId}/complete`, data)
    return response.data
  }

  async getFeedback(data: FeedbackRequest): Promise<FeedbackResponse> {
    const response = await apiClient.post("/ai-chat/feedback", data)
    return response.data
  }

  async getSessions(moduleId: string, page: number = 1, limit: number = 10): Promise<SessionsResponse> {
    const response = await apiClient.get(`/ai-chat/sessions?module_id=${moduleId}&page=${page}&limit=${limit}`)
    return response.data
  }

  async getSessionMessages(sessionId: string): Promise<CompleteSessionResponse> {
    const response = await apiClient.get(`/ai-chat/sessions/${sessionId}/messages`)
    return response.data
  }

  async getProfessorResources(sessionId: string): Promise<any> {
    const response = await apiClient.post(`/ai-chat/resources`, {
      session_id: sessionId
    })
    return response.data
  }
}

export const aiChatService = new AIChatService()
