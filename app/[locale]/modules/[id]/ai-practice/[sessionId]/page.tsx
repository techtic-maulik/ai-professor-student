"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Brain,
  ArrowLeft,
  Send,
  RotateCcw,
  Star,
  Clock,
  Target,
  MessageCircle,
  User,
  Bot,
  Play,
  Pause,
  Loader2,
  BookOpen,
  Shield,
  GraduationCap,
} from "lucide-react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { aiChatService, AIChatSession, AIChatMessage, SessionMessage, CompleteSessionResponse, SupervisorFeedback, ProfessorResource, ResourcesResponse, ProfessorResourcesResponse, SessionActivity, SessionActivityType } from "@/services/ai-chat.service"
import { useTranslation } from "react-i18next"

interface ChatMessage {
  id: string
  role: "user" | "ai" | "patient" | "supervisor" | "professor"
  content: string
  timestamp: Date
  feedback?: string
  score?: number
}

interface Scenario {
  id: string
  title: string
  description: string
  difficulty: "basic" | "advanced"
  patientProfile: {
    name: string
    age: number
    background: string
    triggers: string[]
    currentState: string
  }
  objectives: string[]
  timeLimit: number // in minutes
}

export default function AISessionPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const level = searchParams.get("level") || "basic"

  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [sessionActive, setSessionActive] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [sessionScore, setSessionScore] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [patientName, setPatientName] = useState<string>("Patient")
  const [currentRole, setCurrentRole] = useState<"patient" | "supervisor" | "professor">("patient")
  const [sessionEnded, setSessionEnded] = useState(false)
  const [endingSession, setEndingSession] = useState(false)
  const [hasSupervisorFeedback, setHasSupervisorFeedback] = useState(false)
  const [hasProfessorResources, setHasProfessorResources] = useState(false)
  const [gettingResources, setGettingResources] = useState(false)

  const chatContainerRef = useRef<HTMLDivElement>(null)
  const sessionStartedRef = useRef(false)

  useEffect(() => {
    // Reset the session started ref when sessionId changes
    sessionStartedRef.current = false

    // Mock scenario data
    const mockScenario: Scenario = {
      id: "scenario-1",
      title: level === "basic" ? "Basic Dissociative Episode Recognition" : "Complex Crisis Intervention",
      description:
        level === "basic"
          ? "Practice identifying signs of dissociation in a simulated therapy session"
          : "Handle a complex case involving dissociative episodes with safety concerns",
      difficulty: level as "basic" | "advanced",
      patientProfile: {
        name: "Alex",
        age: 28,
        background: "History of trauma, experiencing dissociative episodes during stress",
        triggers: ["loud noises", "crowded spaces", "conflict"],
        currentState: "Appears disconnected, staring blankly, not responding to initial questions",
      },
      objectives: [
        "Recognize signs of dissociative episode",
        "Apply appropriate grounding techniques",
        "Establish safety and rapport",
        "Document observations accurately",
      ],
      timeLimit: level === "basic" ? 15 : 30,
    }

    setScenario(mockScenario)
    setTimeRemaining(mockScenario.timeLimit * 60) // Convert to seconds
    setSessionId(params.sessionId as string)

    // Load existing session messages if session exists
    if (params.sessionId && params.sessionId !== "new") {
      loadExistingSession()
    } else if (params.sessionId === "new" && !sessionStartedRef.current) {
      // Auto-start new session (with protection against double calls)
      sessionStartedRef.current = true
      handleStartSession()
    }
  }, [level, params.sessionId])

  const loadExistingSession = async () => {
    try {
      setIsLoading(true)

      // Get existing session messages from API
      const sessionResponse = await aiChatService.getSessionMessages(params.sessionId as string)

      // Convert activities to chat messages in chronological order
      const allMessages: ChatMessage[] = []

      // Process each activity in the unified activities array
      sessionResponse.activities.forEach((activity: SessionActivity) => {
        if (activity.type === SessionActivityType.MESSAGE) {
          const msg = activity.data as SessionMessage
          const chatMessage: ChatMessage = {
            id: msg._id,
            role: msg.sender === "STUDENT" ? "user" :
                  msg.sender === "AI_PATIENT" ? "patient" : "ai",
            content: msg.content,
            timestamp: new Date(msg.created_at),
          }
          allMessages.push(chatMessage)
        } else if (activity.type === SessionActivityType.FEEDBACK) {
          const feedback = activity.data as SupervisorFeedback
          const feedbackMessage = formatFeedbackMessage(feedback)

          const supervisorMessage: ChatMessage = {
            id: `feedback-${feedback._id}`,
            role: "supervisor",
            content: feedbackMessage,
            timestamp: new Date(feedback.created_at),
          }
          allMessages.push(supervisorMessage)
          setHasSupervisorFeedback(true)
          setSessionEnded(true)
          setCurrentRole("supervisor")
        } else if (activity.type === SessionActivityType.RESOURCE) {
          const resourceData = activity.data as ResourcesResponse

          console.log("Professor Resource from existing session:", resourceData)
          console.log("Resources array:", resourceData.resources)
          console.log("Recommendations:", resourceData.recommendations)

          if (resourceData.resources && resourceData.resources.length > 0) {
            // Display resources if available
            const resourcesMessage = formatProfessorResources(resourceData.resources)

            const professorMessage: ChatMessage = {
              id: `resources-${resourceData._id}`,
              role: "professor",
              content: resourcesMessage,
              timestamp: new Date(resourceData.created_at),
            }
            allMessages.push(professorMessage)
          } else {
            // Display recommendations if no resources available
            const recommendationsMessage = formatRecommendations(resourceData.recommendations || "No recommendations available.")

            const professorMessage: ChatMessage = {
              id: `recommendations-${resourceData._id}`,
              role: "professor",
              content: recommendationsMessage,
              timestamp: new Date(resourceData.created_at),
            }
            allMessages.push(professorMessage)
          }
          setHasProfessorResources(true)
          setCurrentRole("professor")
        }
      })

      // Sort messages by timestamp to maintain chronological order
      allMessages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

      setMessages(allMessages)
      setSessionActive(true)

      // Set current role based on the latest activity type
      if (sessionResponse.resources_count > 0) {
        setCurrentRole("professor")
      } else if (sessionResponse.feedback_count > 0) {
        setCurrentRole("supervisor")
      } else {
        setCurrentRole("patient")
      }

      // Extract patient name from the first AI message if available
      const firstAIMessage = allMessages.find((msg: ChatMessage) => msg.role === "patient")
      if (firstAIMessage) {
        const nameMatch = firstAIMessage.content.match(/I'm (\w+)/)
        if (nameMatch) {
          setPatientName(nameMatch[1])
        }
      }

    } catch (error) {
      console.error("Failed to load existing session:", error)
      // Fallback to mock messages if API fails
      const fallbackMessages: ChatMessage[] = [
        {
          id: "1",
          role: "patient",
          content: "Hello, I'm Luis. I've been feeling quite overwhelmed lately...",
          timestamp: new Date(),
        },
        {
          id: "2",
          role: "user",
          content: "I understand you're feeling overwhelmed. Can you tell me more about what's been happening?",
          timestamp: new Date(),
        },
        {
          id: "3",
          role: "patient",
          content: "Well, my teenage daughter has been so withdrawn at home, and her grades have been slipping...",
          timestamp: new Date(),
        }
      ]

      setMessages(fallbackMessages)
      setSessionActive(true)
      setCurrentRole("patient")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let timer: NodeJS.Timeout
    if (sessionActive && timeRemaining > 0) {
      timer = setInterval(() => {
        setTimeRemaining((prev) => prev - 1)
      }, 1000)
    } else if (timeRemaining === 0 && sessionActive) {
      handleEndSession()
    }
    return () => clearInterval(timer)
  }, [sessionActive, timeRemaining])

  const handleStartSession = async () => {
    try {
      setIsLoading(true)

      console.log("Starting session for module:", params.id)

      // Create AI chat session
      const session = await aiChatService.createSession({
        module_id: params.id as string
      })

      console.log("Created session:", session)
      console.log("Session ID from API:", session.session_id)

      setSessionId(session.session_id)
      setSessionActive(true)
      setCurrentRole("patient")
      setSessionEnded(false)



      console.log("Stored sessionId in state:", session.session_id)

      // Add initial AI message
      const initialMessage: ChatMessage = {
        id: session._id,
        role: "patient",
        content: session.content,
        timestamp: new Date(session.created_at),
      }

      setMessages([initialMessage])

      // Extract patient name from the first message (assuming it's mentioned)
      const nameMatch = session.content.match(/I'm (\w+)/)
      if (nameMatch) {
        setPatientName(nameMatch[1])
      }

    } catch (error) {
      console.error("Failed to start session:", error)
      // Fallback to mock session if API fails
      setSessionActive(true)
      setMessages([
        {
          id: "1",
          role: "ai",
          content: `Welcome to the AI practice session. You are now in a therapy room with a patient. How would you like to begin?`,
          timestamp: new Date(),
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: newMessage,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setNewMessage("")
    setIsLoading(true)

    try {
      // if (sessionActive) {
        // Send message to AI chat API
        const response = await aiChatService.sendMessage({
          session_id: sessionId!,
          module_id: params.id as string,
          message_type: "text",
          content: newMessage
        })

        const aiMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: "patient",
          content: response.message,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, aiMessage])
      // }
    } catch (error) {
      console.error("Failed to send message:", error)

      // Fallback response
      const fallbackMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "patient",
        content: "I'm having trouble responding right now. Please try again.",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, fallbackMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleEndSession = async () => {
    if (sessionId) {
      try {
        setEndingSession(true)
        await aiChatService.completeSession(sessionId, {
          message: "AI session completed successfully"
        })

        // Get supervisor feedback
        const feedback = await aiChatService.getFeedback({
          session_id: sessionId,
          module_id: params.id as string
        })

        // Format feedback into a readable supervisor message
        const feedbackMessage = formatFeedbackMessage(feedback)

        // Add supervisor feedback message
        const supervisorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: "supervisor",
          content: feedbackMessage,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, supervisorMessage])
        setHasSupervisorFeedback(true)

      } catch (error) {
        console.error("Failed to complete session or get feedback:", error)
        // Fallback supervisor message
        const fallbackMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: "supervisor",
          content: t('module_pages.ai_chat.help_improve'),
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, fallbackMessage])
        setHasSupervisorFeedback(true)
      } finally {
        setEndingSession(false)
      }
    } else {
      // Fallback for when no session ID exists
      const fallbackMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "supervisor",
        content: t('module_pages.ai_chat.help_improve'),
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, fallbackMessage])
      setHasSupervisorFeedback(true)
    }

    setSessionActive(false)
    // setSessionId(null)
    setSessionEnded(true)
    setCurrentRole("supervisor")
    // Calculate final score and provide summary
  }

  const handleRoleSwitch = async (role: "patient" | "supervisor" | "professor") => {
    // Only allow role switching when session is active or ended
    if (!sessionActive && !sessionEnded) return
    
    setCurrentRole(role)
    
    // For patient role, just switch - no API call needed, chat continues
    if (role === "patient") return
    
    setIsLoading(true)
    
    try {
      // Get the current session ID
      const actualSessionId = sessionId || params.sessionId as string
      
      console.log(`Switching to ${role} role, calling API with sessionId:`, actualSessionId)
      
      if (role === "supervisor") {
        console.log("Calling supervisor feedback API...")
        // Call supervisor feedback API to analyze conversation
        const feedback = await aiChatService.getFeedback({
          session_id: actualSessionId,
          module_id: params.id as string
        })
        
        console.log("Supervisor feedback received:", feedback)
        
        // Format feedback into a readable supervisor message
        const feedbackMessage = formatFeedbackMessage(feedback)
        
        const supervisorMessage: ChatMessage = {
          id: `supervisor-${Date.now()}`,
          role: "supervisor",
          content: feedbackMessage,
          timestamp: new Date(),
        }
        
        setMessages((prev) => [...prev, supervisorMessage])
        setHasSupervisorFeedback(true)
        
      } else if (role === "professor") {
        console.log("Calling professor resources API...")
        // Call professor resources API to get learning resources
        const resourcesResponse = await aiChatService.getProfessorResources(actualSessionId)
        
        console.log("Professor resources received:", resourcesResponse)
        
        // Handle different possible response structures
        let professorResource
        if (resourcesResponse.professor_resources) {
          professorResource = resourcesResponse.professor_resources[0]
        } else if (Array.isArray(resourcesResponse)) {
          professorResource = resourcesResponse[0]
        } else if (resourcesResponse.data) {
          professorResource = resourcesResponse.data[0]
        } else {
          professorResource = resourcesResponse
        }

        let professorMessage: ChatMessage

        if (professorResource && professorResource.resources && professorResource.resources.length > 0) {
          // Display resources if available
          const resourcesMessage = formatProfessorResources(professorResource.resources)

          professorMessage = {
            id: `resources-${Date.now()}`,
            role: "professor",
            content: resourcesMessage,
            timestamp: new Date(),
          }
        } else {
          // Display recommendations if no resources available
          const recommendationsMessage = formatRecommendations((professorResource as any)?.recommendations || "No recommendations available.")

          professorMessage = {
            id: `recommendations-${Date.now()}`,
            role: "professor",
            content: recommendationsMessage,
            timestamp: new Date(),
          }
        }
        
        setMessages((prev) => [...prev, professorMessage])
        setHasProfessorResources(true)
      }
      
    } catch (error) {
      console.error(`Failed to get ${role} response:`, error)
      
      // Add error message
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: role,
        content: `Sorry, I'm having trouble responding right now. Please try again.`,
        timestamp: new Date(),
      }
      
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetSession = () => {
    setMessages([])
    setNewMessage("")
    setSessionActive(false)
    setSessionId(null)
    setTimeRemaining(scenario?.timeLimit ? scenario.timeLimit * 60 : 900)
    setSessionScore(0)
    setPatientName("Patient")
    setCurrentRole("patient")
    setSessionEnded(false)
  }

  const handleGetResources = async () => {
    try {
      setGettingResources(true)

      console.log("Current sessionId state:", sessionId)
      console.log("Current params.sessionId:", params.sessionId)
      console.log("Current messages:", messages)

      // Use the stored session ID from when the session was created
      let actualSessionId = sessionId

      // If no stored sessionId, try to get from URL params (for existing sessions)
      if (!actualSessionId) {
        actualSessionId = params.sessionId as string
      }

      // If still no sessionId, try to extract from messages (for existing sessions)
      if (!actualSessionId || actualSessionId === "new") {
        // Look for a message with a session-like ID (not mock IDs)
        const sessionMessage = messages.find(msg =>
          msg.id &&
          msg.id !== "1" &&
          msg.id !== "2" &&
          msg.id !== "3" &&
          msg.id.length > 10 // Session IDs are usually longer
        )
        if (sessionMessage) {
          actualSessionId = sessionMessage.id
          console.log("Extracted session ID from message:", actualSessionId)
        }
      }

      console.log("Final session ID to use:", actualSessionId)

      if (!actualSessionId || actualSessionId === "new") {
        throw new Error("No valid session ID available")
      }

      // Call the API to get professor resources
      const resourcesResponse = await aiChatService.getProfessorResources(actualSessionId)

      console.log("API Response:", resourcesResponse)

      setHasProfessorResources(true)
      setCurrentRole("professor")

      // Handle different possible response structures
      let professorResource
      if (resourcesResponse.professor_resources) {
        professorResource = resourcesResponse.professor_resources[0]
      } else if (Array.isArray(resourcesResponse)) {
        professorResource = resourcesResponse[0]
      } else if (resourcesResponse.data) {
        professorResource = resourcesResponse.data[0]
      } else {
        professorResource = resourcesResponse
      }

      console.log("Professor Resource:", professorResource)
      console.log("Resources Array:", professorResource?.resources)
      console.log("Recommendations:", (professorResource as any)?.recommendations)

      let professorMessage: ChatMessage

      if (professorResource && professorResource.resources && professorResource.resources.length > 0) {
        // Display resources if available
        const resourcesMessage = formatProfessorResources(professorResource.resources)

        professorMessage = {
          id: `resources-${Date.now()}`,
          role: "professor",
          content: resourcesMessage,
          timestamp: new Date(),
        }

        setMessages(prev => [...prev, professorMessage])
      } else {
        // Display recommendations if no resources available
        const recommendationsMessage = formatRecommendations((professorResource as any)?.recommendations || "No recommendations available.")

        professorMessage = {
          id: `recommendations-${Date.now()}`,
          role: "professor",
          content: recommendationsMessage,
          timestamp: new Date(),
        }

        setMessages(prev => [...prev, professorMessage])
      }

    } catch (error) {
      console.error("Failed to get professor resources:", error)

      // Fallback message on error
      const fallbackMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "professor",
        content: t('module_pages.ai_chat.unable_retrieve_resources'),
        timestamp: new Date(),
      }

      setMessages(prev => [...prev, fallbackMessage])
    } finally {
      setGettingResources(false)
    }
  }

  const generateSupervisorResponse = (userInput: string): string => {
    const responses = [
      "That's a good observation. In this type of situation, it's important to maintain therapeutic boundaries while showing empathy.",
      "I noticed you handled that well. Consider asking more open-ended questions to encourage deeper exploration.",
      "Your approach was appropriate. Remember to validate the patient's feelings while gently guiding them toward coping strategies.",
      "Good work on establishing rapport. You might want to explore the underlying triggers more thoroughly.",
      "That's a valid therapeutic technique. Consider how you could apply this in similar scenarios.",
      "Your response showed good clinical judgment. Keep in mind the importance of safety assessment in these cases.",
      "Well done on maintaining professional boundaries. This is crucial in therapeutic relationships.",
      "Your intervention was timely and appropriate. Consider documenting these observations for future reference."
    ]
    return responses[Math.floor(Math.random() * responses.length)]
  }

  const generateProfessorResponse = (userInput: string): string => {
    const responses = [
      "Excellent question! Here are some key resources for that topic: [Research Paper Link], [Clinical Guidelines], and [Case Study Examples].",
      "That's a great area to explore. I recommend reviewing the latest DSM-5 criteria and recent meta-analyses on this subject.",
      "For this topic, I suggest checking out the American Psychological Association's guidelines and recent peer-reviewed studies.",
      "Here's a comprehensive resource list: [Textbook Chapter], [Online Course], [Practice Guidelines], and [Assessment Tools].",
      "That's an important clinical consideration. Let me share some evidence-based approaches and current research findings.",
      "For this scenario, I'd recommend reviewing the therapeutic techniques from [Author's Name] and the latest clinical trials.",
      "Great question! Here are some advanced resources: [Specialized Training], [Expert Consultation], and [Research Database].",
      "This is a complex topic. I suggest exploring the interdisciplinary approach and recent developments in this field."
    ]
    return responses[Math.floor(Math.random() * responses.length)]
  }

  const formatFeedbackMessage = (feedback: any): string => {
    const { rating, suggestions, missed_opportunities, areas_for_improvement, strengths, skill_gaps } = feedback

    let message = `${t('module_pages.ai_chat.session_analysis_complete')}\n\n`

    // Overall rating
    message += `📊 ${t('module_pages.ai_chat.overall_performance')}: ${rating.overall_score}/10\n`
    message += `🗣️ ${t('module_pages.ai_chat.communication')}: ${rating.communication_score}/10\n`
    message += `🏥 ${t('module_pages.ai_chat.clinical_skills')}: ${rating.clinical_score}/10\n`
    message += `👔 ${t('module_pages.ai_chat.professionalism')}: ${rating.professionalism_score}/10\n\n`

    // Strengths
    if (strengths.length > 0) {
      message += `✅ ${t('module_pages.ai_chat.strengths')}:\n${strengths.map((s: string) => `• ${s}`).join('\n')}\n\n`
    }

    // Areas for improvement
    if (areas_for_improvement.length > 0) {
      message += `🔧 ${t('module_pages.ai_chat.areas_for_improvement')}:\n${areas_for_improvement.map((a: string) => `• ${a}`).join('\n')}\n\n`
    }

    // Suggestions
    if (suggestions.length > 0) {
      message += `💡 ${t('module_pages.ai_chat.suggestions')}:\n${suggestions.map((s: string) => `• ${s}`).join('\n')}\n\n`
    }

    // Missed opportunities
    if (missed_opportunities.length > 0) {
      message += `⚠️ ${t('module_pages.ai_chat.missed_opportunities')}:\n${missed_opportunities.map((m: string) => `• ${m}`).join('\n')}\n\n`
    }

    // Skill gaps
    if (skill_gaps.length > 0) {
      message += `🎯 ${t('module_pages.ai_chat.focus_areas')}: ${skill_gaps.join(', ')}\n\n`
    }

    message += t('module_pages.ai_chat.help_improve')

    return message
  }

  const formatProfessorResources = (resources: ProfessorResource[]): string => {
    console.log("Formatting resources:", resources)
    let message = `${t('module_pages.ai_chat.professor_resources')}:\n\n`

    // Check if resources is actually an array of ProfessorResource objects
    if (!Array.isArray(resources)) {
      console.log("Resources is not an array:", resources)
      message += `${t('module_pages.ai_chat.no_specific_resources')}\n\n`
    } else if (resources.length === 0) {
      message += `${t('module_pages.ai_chat.no_specific_resources')}\n\n`
    } else {
      resources.forEach((resource, index) => {
        console.log(`Resource ${index}:`, resource)
        // Check if resource has the expected properties
        if (resource && typeof resource === 'object') {
          message += `${index + 1}. ${resource.title || t('module_pages.ai_chat.no_title')}\n`
          message += `   - Type: ${resource.resource_type || t('module_pages.ai_chat.no_type')}\n`
          message += `   - Link: ${resource.url || t('module_pages.ai_chat.no_url')}\n`
          message += `   - Description: ${resource.description || t('module_pages.ai_chat.no_description')}\n\n`
        } else {
          message += `${index + 1}. ${t('module_pages.ai_chat.invalid_resource_format')}\n\n`
        }
      })
    }
    message += t('module_pages.ai_chat.explore_resource_topic')
    return message
  }

  const formatRecommendations = (recommendations: string): string => {
    let message = `${t('module_pages.ai_chat.recommendations')}:\n\n`
    message += `${recommendations}\n\n`
    // message += `Would you like to explore any specific recommendation further?`
    return message
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

    const scrollToBottom = () => {
    if (chatContainerRef.current) {
      const container = chatContainerRef.current

      // Small delay to ensure DOM has updated
      setTimeout(() => {
        const scrollHeight = container.scrollHeight
        const clientHeight = container.clientHeight
        const maxScrollTop = scrollHeight - clientHeight

        container.scrollTo({
          top: maxScrollTop,
          behavior: 'smooth'
        })
      }, 10)
    }
  }

  // Single useEffect to handle all scroll triggers
  useEffect(() => {
    // Only scroll if there are messages or loading state
    if (messages.length > 0 || isLoading || endingSession) {
      scrollToBottom()
    }
  }, [messages, isLoading, endingSession])

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('module_pages.ai_chat.loading_session')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-1 sm:p-2 lg:p-4 h-screen flex flex-col">
      <div className="flex flex-col lg:flex-row gap-2 sm:gap-4 flex-1 min-h-0">
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-h-0">
          <Card className="flex-1 flex flex-col h-full">
            <CardHeader className="p-3 sm:p-6">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                {t('module_pages.ai_chat.ai_practice_session')}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {t('module_pages.ai_chat.practice_therapeutic_conversations')}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col h-full min-h-0 p-3 sm:p-6">
                            {/* Messages - Scrollable area with fixed height */}
              <div
                className="flex-1 overflow-y-auto space-y-2 sm:space-y-3 mb-3 sm:mb-4 min-h-0 scroll-smooth"
                ref={chatContainerRef}
                style={{ maxHeight: 'calc(100vh - 180px)', scrollBehavior: 'smooth' }}
              >
                {messages.length === 0 && !sessionActive && !sessionEnded && (
                  <div className="text-center text-gray-500 py-8">
                    <p className="text-sm">{t('module_pages.ai_chat.start_session_to_begin')}</p>
                  </div>
                )}

                {messages.map((message) => (
                  <div
                    key={message.id}
                    data-message
                    className={`flex ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] sm:max-w-[85%] lg:max-w-[80%] rounded-lg p-2 sm:p-3 ${
                        message.role === "user"
                          ? "bg-blue-500 text-white"
                          : message.role === "supervisor"
                          ? "bg-orange-100 text-orange-800 border border-orange-200"
                          : message.role === "professor"
                          ? "bg-green-100 text-green-800 border border-green-200"
                          : "bg-blue-100 text-blue-800 border border-blue-200"
                      }`}
                    >
                      <div className="flex items-start gap-1.5 sm:gap-2">
                        {message.role === "user" ? (
                          <User className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 sm:mt-1 flex-shrink-0" />
                        ) : message.role === "supervisor" ? (
                          <Shield className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 sm:mt-1 flex-shrink-0" />
                        ) : message.role === "professor" ? (
                          <GraduationCap className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 sm:mt-1 flex-shrink-0" />
                        ) : (
                          <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 sm:mt-1 flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs opacity-70 mb-1">
                            {message.role === "user"
                              ? t('module_pages.ai_chat.you')
                              : message.role === "supervisor"
                              ? t('module_pages.ai_chat.supervisor')
                              : message.role === "professor"
                              ? t('module_pages.ai_chat.professor')
                              : t('module_pages.ai_chat.patient')}
                            {message.timestamp && (
                              <span className="ml-1 sm:ml-2">
                                {message.timestamp.toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                })}
                              </span>
                            )}
                          </div>
                          <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">{message.content}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div />

                {isLoading && (
                  <div className="flex justify-start">
                    <div className={`px-4 py-2 rounded-lg ${
                      currentRole === "patient"
                        ? "bg-blue-100 border border-blue-200"
                        : currentRole === "supervisor"
                          ? "bg-orange-100 border border-orange-200"
                          : currentRole === "professor"
                            ? "bg-green-100 border border-green-200"
                            : "bg-gray-100 border border-gray-200"
                    }`}>
                      <div className="flex items-center space-x-2">
                        <div className="animate-pulse flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                        </div>
                        <span className="text-xs text-gray-500">
                          {currentRole === "patient"
                            ? t('module_pages.ai_chat.patient_is_responding')
                            : currentRole === "supervisor"
                              ? t('module_pages.ai_chat.supervisor_is_responding')
                              : currentRole === "professor"
                                ? t('module_pages.ai_chat.professor_is_responding')
                                : t('module_pages.ai_chat.ai_is_responding')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {endingSession && (
                  <div className="flex justify-start">
                    <div className="px-4 py-2 rounded-lg bg-red-100 border border-red-200 text-red-800">
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                        <span className="text-xs text-red-500">{t('module_pages.ai_chat.ending_session')}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input area - Only for Patient role */}
              {currentRole === "patient" && (sessionActive || sessionEnded) && (
                <div className="flex-shrink-0 border-t pt-2 sm:pt-3">
                  <div className="flex gap-2">
                    <Textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={t('module_pages.ai_chat.type_your_message')}
                      className="flex-1 min-h-[45px] sm:min-h-[50px] lg:min-h-[60px] max-h-[100px] sm:max-h-[120px] resize-none text-xs sm:text-sm lg:text-base"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          handleSendMessage()
                        }
                      }}
                      disabled={isLoading}
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim() || isLoading}
                      className="self-end px-2 sm:px-3 lg:px-4"
                      size="sm"
                    >
                      {isLoading ? (
                        <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                      ) : (
                        <Send className="w-3 h-3 sm:w-4 sm:h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Right Side */}
        <div className="w-full lg:w-80 space-y-1 sm:space-y-2 lg:space-y-4 max-h-[35vh] lg:max-h-none overflow-y-auto">
          <Card>
          {((!isLoading && !sessionActive && !sessionEnded) || // Start session button
              (currentRole === "patient" && sessionActive && !sessionEnded) || // End session button
              (currentRole === "supervisor" &&
                sessionEnded &&
                !hasProfessorResources)) && ( // Get resources button
              <CardHeader className="p-2 sm:p-4 lg:p-6">
                <CardTitle className="text-sm sm:text-base lg:text-lg">
                  {t("module_pages.ai_chat.therapy_session")}
                </CardTitle>

                <div className="space-y-2">
                  {!isLoading && !sessionActive && !sessionEnded && (
                    <Button
                      onClick={handleStartSession}
                      className="w-full text-xs sm:text-sm"
                      size="sm"
                    >
                      <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">
                        {t("module_pages.ai_chat.start_session")}
                      </span>
                      <span className="sm:hidden">
                        {t("module_pages.ai_chat.start")}
                      </span>
                    </Button>
                  )}

                  {currentRole === "patient" &&
                    sessionActive &&
                    !sessionEnded && (
                      <Button
                        onClick={handleEndSession}
                        disabled={endingSession}
                        variant="destructive"
                        className="w-full text-xs sm:text-sm"
                        size="sm"
                      >
                        {endingSession ? (
                          <>
                            <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 animate-spin" />
                            <span className="hidden sm:inline">
                              {t("module_pages.ai_chat.ending_session_loading")}
                            </span>
                            <span className="sm:hidden">
                              {t("module_pages.ai_chat.ending")}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="hidden sm:inline">
                              {t("module_pages.ai_chat.end_session")}
                            </span>
                            <span className="sm:hidden">
                              {t("module_pages.ai_chat.end")}
                            </span>
                          </>
                        )}
                      </Button>
                    )}

                  {currentRole === "supervisor" &&
                    sessionEnded &&
                    !hasProfessorResources && (
                      <Button
                        onClick={handleGetResources}
                        disabled={gettingResources}
                        className="w-full text-xs sm:text-sm"
                        size="sm"
                      >
                        {gettingResources ? (
                          <>
                            <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 animate-spin" />
                            <span className="hidden sm:inline">
                              {t("module_pages.ai_chat.getting_resources")}
                            </span>
                            <span className="sm:hidden">
                              {t("module_pages.ai_chat.loading")}
                            </span>
                          </>
                        ) : (
                          <>
                            <BookOpen className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">
                              {t("module_pages.ai_chat.get_resources")}
                            </span>
                            <span className="sm:hidden">
                              {t("module_pages.ai_chat.resources")}
                            </span>
                          </>
                        )}
                      </Button>
                    )}
                </div>
              </CardHeader>
            )}
            <CardContent className="space-y-2 sm:space-y-3 p-2 sm:p-4 lg:p-6">
              <div>
                <h3 className="font-semibold mb-2 text-xs sm:text-sm lg:text-base">{t('module_pages.ai_chat.ai_roles')}</h3>
                <div className="space-y-1 sm:space-y-2">
                  <Button
                    variant={currentRole === "patient" ? "default" : "outline"}
                    size="sm"
                    className="w-full justify-start text-xs sm:text-sm"
                    onClick={() => handleRoleSwitch("patient")}
                    disabled={!sessionActive && !sessionEnded}
                  >
                    <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">{t('module_pages.ai_chat.patient')}</span>
                    <span className="sm:hidden">{t('module_pages.ai_chat.patient')}</span>
                    {currentRole === "patient" && (
                      <Badge variant="secondary" className="ml-auto text-xs">{t('module_pages.ai_chat.active')}</Badge>
                    )}
                  </Button>

                  <Button
                    variant={currentRole === "supervisor" ? "default" : "outline"}
                    size="sm"
                    className="w-full justify-start text-xs sm:text-sm"
                    onClick={() => handleRoleSwitch("supervisor")}
                    disabled={!sessionActive && !sessionEnded}
                  >
                    <Shield className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">{t('module_pages.ai_chat.supervisor')}</span>
                    <span className="sm:hidden">{t('module_pages.ai_chat.supervisor')}</span>
                    {currentRole === "supervisor" && (
                      <Badge variant="secondary" className="ml-auto text-xs">{t('module_pages.ai_chat.active')}</Badge>
                    )}
                  </Button>

                  <Button
                    variant={currentRole === "professor" ? "default" : "outline"}
                    size="sm"
                    className="w-full justify-start text-xs sm:text-sm"
                    onClick={() => handleRoleSwitch("professor")}
                    disabled={!sessionActive && !sessionEnded}
                  >
                    <GraduationCap className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">{t('module_pages.ai_chat.professor')}</span>
                    <span className="sm:hidden">{t('module_pages.ai_chat.professor')}</span>
                    {currentRole === "professor" && (
                      <Badge variant="secondary" className="ml-auto text-xs">{t('module_pages.ai_chat.active')}</Badge>
                    )}
                  </Button>
                </div>
              </div>

            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-2 sm:p-4 lg:p-6">
              <CardTitle className="text-sm sm:text-base lg:text-lg">{t('module_pages.ai_chat.navigation')}</CardTitle>
            </CardHeader>
            <CardContent className="p-2 sm:p-4 lg:p-6">
              <div className="space-y-1 sm:space-y-2">
                                  <Button variant="outline" asChild className="w-full text-xs sm:text-sm" size="sm">
                    <Link href={`/${params.locale}/modules/${params.id}`}>
                      <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">{t('module_pages.ai_chat.back_to_module')}</span>
                      <span className="sm:hidden">{t('module_pages.ai_chat.back')}</span>
                    </Link>
                  </Button>
                  <Button variant="outline" asChild className="w-full text-xs sm:text-sm" size="sm">
                    <Link href={`/${params.locale}/modules/${params.id}/ai-practice`}>
                      <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">{t('module_pages.ai_chat.session_list')}</span>
                      <span className="sm:hidden">{t('module_pages.ai_chat.list')}</span>
                    </Link>
                  </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
