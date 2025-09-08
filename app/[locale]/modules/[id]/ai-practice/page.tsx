"use client";

import { useState, useEffect, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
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
  Plus,
  Calendar,
  Activity,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  aiChatService,
  AIChatSession,
  AIChatMessage,
  SessionListItem,
} from "@/services/ai-chat.service";
import { useTranslation } from "react-i18next";

interface ChatMessage {
  id: string;
  role: "user" | "ai" | "patient";
  content: string;
  timestamp: Date;
  feedback?: string;
  score?: number;
}

interface Scenario {
  id: string;
  title: string;
  description: string;
  difficulty: "basic" | "advanced";
  patientProfile: {
    name: string;
    age: number;
    background: string;
    triggers: string[];
    currentState: string;
  };
  objectives: string[];
  timeLimit: number; // in minutes
}

export default function AIPracticePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const level = searchParams.get("level") || "basic";

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSessions, setTotalSessions] = useState(0);
  const sessionsPerPage = 10;

  useEffect(() => {
    // Mock scenario data
    const mockScenario: Scenario = {
      id: "scenario-1",
      title:
        level === "basic"
          ? "Basic Dissociative Episode Recognition"
          : "Complex Crisis Intervention",
      description:
        level === "basic"
          ? "Practice identifying signs of dissociation in a simulated therapy session"
          : "Handle a complex case involving dissociative episodes with safety concerns",
      difficulty: level as "basic" | "advanced",
      patientProfile: {
        name: "Alex",
        age: 28,
        background:
          "History of trauma, experiencing dissociative episodes during stress",
        triggers: ["loud noises", "crowded spaces", "conflict"],
        currentState:
          "Appears disconnected, staring blankly, not responding to initial questions",
      },
      objectives: [
        "Recognize signs of dissociative episode",
        "Apply appropriate grounding techniques",
        "Establish safety and rapport",
        "Document observations accurately",
      ],
      timeLimit: level === "basic" ? 15 : 30,
    };

    setScenario(mockScenario);
    loadSessions(1);
  }, [level, params.id]);

  const loadSessions = async (page: number = 1) => {
    try {
      setIsLoading(true);
      const sessionsResponse = await aiChatService.getSessions(
        params.id as string,
        page,
        sessionsPerPage
      );
      setSessions(sessionsResponse.data);
      setTotalPages(sessionsResponse.pagination_data.totalPages);
      setTotalSessions(sessionsResponse.pagination_data.total);
      setCurrentPage(page);
    } catch (error) {
      console.error("Failed to load sessions:", error);
      // Mock sessions for development
      const mockSessions = [
        {
          _id: "session-1",
          module_id: params.id as string,
          student_id: "student-1",
          created_by: "student-1",
          created_by_role: "student",
          status: "ACTIVE",
          started_at: "2025-01-24T10:00:00.000Z",
          ended_at: "2025-01-24T10:15:00.000Z",
          total_messages: 25,
          student_messages: 12,
          ai_messages: 13,
          session_title: "Cardiology Practice Session",
          session_description: "AI practice session for cardiology module",
          session_metadata: null,
          scenario: "Mock scenario for cardiology practice",
          deleted_at: null,
          created_at: "2025-01-24T10:00:00.000Z",
          updated_at: "2025-01-24T10:15:00.000Z",
          __v: 0,
        },
        {
          _id: "session-2",
          module_id: params.id as string,
          student_id: "student-1",
          created_by: "student-1",
          created_by_role: "student",
          status: "COMPLETED",
          started_at: "2025-01-24T11:00:00.000Z",
          ended_at: "2025-01-24T11:30:00.000Z",
          total_messages: 30,
          student_messages: 15,
          ai_messages: 15,
          session_title: "Advanced Cardiology Practice",
          session_description:
            "Advanced AI practice session for cardiology module",
          session_metadata: null,
          scenario: "Mock scenario for advanced cardiology practice",
          deleted_at: null,
          created_at: "2025-01-24T11:00:00.000Z",
          updated_at: "2025-01-24T11:30:00.000Z",
          __v: 0,
        },
      ];

      // Simulate pagination for mock data
      const startIndex = (page - 1) * sessionsPerPage;
      const endIndex = startIndex + sessionsPerPage;
      const paginatedSessions = mockSessions.slice(startIndex, endIndex);

      setSessions(paginatedSessions);
      setTotalPages(Math.ceil(mockSessions.length / sessionsPerPage));
      setTotalSessions(mockSessions.length);
      setCurrentPage(page);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="default" className="bg-green-100 text-green-800">
            {t("module_pages.completed")}
          </Badge>
        );
      case "active":
        return (
          <Badge variant="default" className="bg-blue-100 text-blue-800">
            {t("module_pages.active")}
          </Badge>
        );
      case "in_progress":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            {t("module_pages.in_progress")}
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="outline" className="bg-gray-100 text-gray-800">
            {t("module_pages.pending")}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-gray-100 text-gray-800">
            {status}
          </Badge>
        );
    }
  };

  if (!scenario) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {t("module_pages.loading_ai_practice")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="px-2 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="mx-auto">
          {/* Header */}
          <Card className="mb-4 sm:mb-6">
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <CardTitle className="text-xl sm:text-2xl flex items-center gap-2">
                    <Brain className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                    {t("module_pages.ai_practice_sessions")}
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    {scenario.title} - {scenario.description}
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2 sm:space-x-4">
                  <Button
                    variant="ghost"
                    asChild
                    size="sm"
                    className="text-xs sm:text-sm"
                  >
                    <Link href={`/${params.locale}/modules/${params.id}`}>
                      <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">
                        {t("module_pages.back_to_module")}
                      </span>
                      <span className="sm:hidden">
                        {t("module_pages.back")}
                      </span>
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Sessions List */}
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle className="text-lg sm:text-xl">
                  {t("module_pages.your_practice_sessions")}
                </CardTitle>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 w-full sm:w-auto">
                  {totalSessions > 0 && (
                    <div className="text-xs sm:text-sm text-gray-500">
                      {totalSessions}{" "}
                      {totalSessions !== 1
                        ? t("module_pages.sessions")
                        : t("module_pages.session")}{" "}
                      total
                    </div>
                  )}
                  <Button
                    asChild
                    size="sm"
                    className="w-full sm:w-auto text-xs sm:text-sm"
                  >
                    <Link
                      href={`/${params.locale}/modules/${params.id}/ai-practice/new`}
                    >
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">
                        {t("module_pages.start_new_session")}
                      </span>
                      <span className="sm:hidden">
                        {t("module_pages.new_session")}
                      </span>
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">
                    {t("module_pages.loading_sessions")}
                  </p>
                </div>
              ) : sessions.length === 0 ? (
                <div className="text-center py-8">
                  <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-gray-600 mb-4">
                    {t("module_pages.no_practice_sessions")}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {sessions.map((session) => (
                    <Card
                      key={session._id}
                      className="hover:shadow-md transition-shadow"
                    >
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          <div className="flex items-center space-x-2 sm:space-x-4 flex-1">
                            <div className="flex items-center space-x-2">
                              <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <span className="font-medium text-sm sm:text-base">
                                  {session.session_title}
                                </span>
                                {session.module && (
                                  <div className="text-xs text-gray-500">
                                    {session.module.title}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex-shrink-0">
                              {getStatusBadge(session.status.toLowerCase())}
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 w-full sm:w-auto">
                            <div className="text-xs sm:text-sm text-gray-500 flex items-center space-x-1">
                              <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                              <span>{formatDate(session.created_at)}</span>
                            </div>
                            <div className="text-xs sm:text-sm text-gray-500">
                              {session.total_messages}{" "}
                              {t("module_pages.messages")}
                            </div>
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto text-xs sm:text-sm"
                            >
                              <Link
                                href={`/${params.locale}/modules/${params.id}/ai-practice/${session._id}`}
                              >
                                <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                                <span className="hidden sm:inline">
                                  {t("module_pages.continue")}
                                </span>
                                <span className="sm:hidden">
                                  {t("module_pages.open")}
                                </span>
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-6">
                      <Pagination>
                        <PaginationContent>
                          <PaginationItem>
                            <PaginationPrevious
                              onClick={() =>
                                currentPage > 1 && loadSessions(currentPage - 1)
                              }
                              className={
                                currentPage <= 1
                                  ? "pointer-events-none opacity-50"
                                  : "cursor-pointer"
                              }
                            />
                          </PaginationItem>

                          {/* Show limited page numbers for better UX */}
                          {(() => {
                            const pages = [];
                            const maxVisiblePages = 5;

                            if (totalPages <= maxVisiblePages) {
                              // Show all pages if total is small
                              for (let i = 1; i <= totalPages; i++) {
                                pages.push(i);
                              }
                            } else {
                              // Show first, last, current, and pages around current
                              pages.push(1);

                              if (currentPage > 3) {
                                pages.push("...");
                              }

                              const start = Math.max(2, currentPage - 1);
                              const end = Math.min(
                                totalPages - 1,
                                currentPage + 1
                              );

                              for (let i = start; i <= end; i++) {
                                if (i !== 1 && i !== totalPages) {
                                  pages.push(i);
                                }
                              }

                              if (currentPage < totalPages - 2) {
                                pages.push("...");
                              }

                              if (totalPages > 1) {
                                pages.push(totalPages);
                              }
                            }

                            return pages.map((page, index) => (
                              <PaginationItem key={index}>
                                {page === "..." ? (
                                  <PaginationEllipsis />
                                ) : (
                                  <PaginationLink
                                    onClick={() => loadSessions(page as number)}
                                    isActive={page === currentPage}
                                    className="cursor-pointer"
                                  >
                                    {page}
                                  </PaginationLink>
                                )}
                              </PaginationItem>
                            ));
                          })()}

                          <PaginationItem>
                            <PaginationNext
                              onClick={() =>
                                currentPage < totalPages &&
                                loadSessions(currentPage + 1)
                              }
                              className={
                                currentPage >= totalPages
                                  ? "pointer-events-none opacity-50"
                                  : "cursor-pointer"
                              }
                            />
                          </PaginationItem>
                        </PaginationContent>
                      </Pagination>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
