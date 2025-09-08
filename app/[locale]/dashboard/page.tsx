"use client";

import type React from "react";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RichTextDisplay } from "@/components/ui/rich-text-display";
import {
  BookOpen,
  Users,
  Target,
  MessageSquare,
  Video,
  Award,
  Clock,
  Brain,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  BarChart3,
  Play,
  FileText,
  HelpCircle,
  Star,
  StarIcon,
  Lightbulb,
  ThumbsUp,
  User,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";
import {
  progressService,
  DashboardOverview,
  RecentActivity,
  DashboardResponse,
  AIConversationErrorsSummary,
  type RecentFeedbackPreview,
} from "@/services/progress.service";
import { useRouter, useParams } from "next/navigation";

interface DashboardData {
  overview: DashboardOverview;
  recent_activity: RecentActivity[];
  // NEW: Add enhanced fields (optional for backward compatibility)
  ai_conversation_errors_summary?: AIConversationErrorsSummary[];
  recent_feedback_preview?: RecentFeedbackPreview;
}

interface DashboardStats {
  totalModules: number;
  completedModules: number;
  currentStreak: number;
  totalPoints: number;
  weeklyGoal: number;
  weeklyProgress: number;
}

interface UpcomingTask {
  id: string;
  title: string;
  type: "quiz" | "assignment" | "meeting" | "discussion";
  dueDate: string;
  priority: "high" | "medium" | "low";
  module?: string;
}

// Component to display AI conversation errors
const AIErrorsSummary: React.FC<{ errors: AIConversationErrorsSummary[] }> = ({
  errors,
}) => {
  const { t } = useTranslation();

  if (!errors || errors.length === 0) {
    return (
      <div className="text-gray-500 text-center py-4">
        {t("dashboard.no_conversation_errors")}
      </div>
    );
  }

  return (
    <Card className="bg-white border-gray-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-gray-900">
          <AlertCircle className="h-5 w-5 text-orange-600" />
          {t("dashboard.areas_for_improvement")}
        </CardTitle>
        <CardDescription className="text-gray-600">
          {t("dashboard.skills_identified_for_development")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {errors.map((error, index) => (
            <div
              key={index}
              className="border-l-4 border-orange-400 pl-4 bg-orange-50 p-3 rounded-r-lg"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900 capitalize flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-orange-600" />
                    {error.skill_gap}
                  </h4>
                  <p className="text-sm text-gray-600 mt-1">
                    {error.count === 1
                      ? t("dashboard.occurred_times", { count: error.count })
                      : t("dashboard.occurred_times_plural", {
                          count: error.count,
                        })}
                  </p>
                  <div className="mt-2">
                    <span className="text-xs text-gray-500">
                      {t("dashboard.modules")}:{" "}
                    </span>
                    <span className="text-xs text-gray-700 font-medium">
                      {error.modules.join(", ")}
                    </span>
                  </div>
                </div>
                <span className="bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded-full font-medium">
                  {error.count}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {t("dashboard.last_seen")}:{" "}
                {new Date(error.latest_occurrence).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Component to display recent feedback preview
const RecentFeedbackPreview: React.FC<{ feedback: RecentFeedbackPreview }> = ({
  feedback,
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  if (!feedback) return null;

  const hasAIFeedback = feedback.ai_feedback && feedback.ai_feedback.length > 0;
  const hasProfessorFeedback =
    feedback.professor_feedback && feedback.professor_feedback.length > 0;

  if (!hasAIFeedback && !hasProfessorFeedback) {
    return (
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            {t("dashboard.recent_feedback")}
          </CardTitle>
          <CardDescription className="text-gray-600">
            {t("dashboard.latest_ai_professor_feedback")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-gray-500 text-center py-4">
            {t("dashboard.no_recent_feedback")}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-gray-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-gray-900">
          <MessageSquare className="h-5 w-5 text-blue-600" />
          {t("dashboard.recent_feedback")}
        </CardTitle>
        <CardDescription className="text-gray-600">
          {t("dashboard.latest_ai_professor_feedback")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* AI Feedback Section */}
        {hasAIFeedback && (
          <div className="mb-6">
            <h4 className="text-md font-medium text-blue-700 mb-3 flex items-center gap-2">
              <Brain className="h-4 w-4" />
              {t("dashboard.ai_feedback")}
            </h4>
            <div className="space-y-3">
              {feedback.ai_feedback.map((item) => (
                <div
                  key={item._id}
                  className="border border-blue-200 rounded-lg p-3 bg-blue-50"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-medium text-sm text-gray-900">
                      {item.module_title}
                    </span>
                    {item.overall_score && (
                      <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">
                        {t("dashboard.score")}: {item.overall_score}/10
                      </span>
                    )}
                  </div>

                  {item.strengths.length > 0 && (
                    <div className="mb-2">
                      <span className="text-xs font-medium text-green-700 flex items-center gap-1">
                        <ThumbsUp className="h-3 w-3" />
                        {t("dashboard.strengths")}:
                      </span>
                      <span className="text-xs text-gray-700 ml-1">
                        {item.strengths.join(", ")}
                      </span>
                    </div>
                  )}

                  {item.areas_for_improvement.length > 0 && (
                    <div className="mb-2">
                      <span className="text-xs font-medium text-orange-700 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {t("dashboard.improve")}:
                      </span>
                      <span className="text-xs text-gray-700 ml-1">
                        {item.areas_for_improvement.join(", ")}
                      </span>
                    </div>
                  )}

                  {item.suggestions.length > 0 && (
                    <div className="mb-2">
                      <span className="text-xs font-medium text-purple-700 flex items-center gap-1">
                        <Lightbulb className="h-3 w-3" />
                        {t("dashboard.suggestion")}:
                      </span>
                      <span className="text-xs text-gray-700 ml-1">
                        {item.suggestions[0]}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-2">
                    <Clock className="h-3 w-3" />
                    {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Professor Feedback Section */}
        {hasProfessorFeedback && (
          <div>
            <h4 className="text-md font-medium text-purple-700 mb-3 flex items-center gap-2">
              <User className="h-4 w-4" />
              {t("dashboard.professor_feedback")}
            </h4>
            <div className="space-y-3">
              {feedback.professor_feedback.map((item) => (
                <div
                  key={item._id}
                  className="group border border-purple-200 rounded-lg p-3 bg-purple-50 cursor-pointer hover:bg-purple-100 transition-colors duration-200"
                  onClick={() => {
                    // Redirect to the module page using the module_id
                    if (item.module_id) {
                      router.push(`/${locale}/modules/${item.module_id}`);
                    }
                  }}
                  title={`${t("dashboard.click_to_view_module")}: ${
                    item.module_title
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-medium text-sm text-gray-900">
                      {item.module_title}
                    </span>
                    {item.rating && (
                      <div className="flex items-center gap-1">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                item.rating && i < item.rating
                                  ? "text-yellow-400 fill-current"
                                  : "text-gray-300"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-gray-600 ml-1">
                          ({item.rating}/5)
                        </span>
                      </div>
                    )}
                  </div>

                  <RichTextDisplay
                    content={item.feedback}
                    className="text-sm text-gray-700 mb-2"
                  />

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-purple-600 capitalize font-medium">
                      {item.reviewer_role.toLowerCase().replace("_", " ")}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                      <ArrowRight className="h-3 w-3 text-purple-400 group-hover:translate-x-1 transition-transform duration-200" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  const [upcomingTasks] = useState<UpcomingTask[]>([
    {
      id: "1",
      title: "Social Psychology Quiz",
      type: "quiz",
      dueDate: "2024-01-15",
      priority: "high",
      module: "Social Psychology",
    },
    {
      id: "2",
      title: "Research Paper Draft",
      type: "assignment",
      dueDate: "2024-01-18",
      priority: "medium",
      module: "Research Methods",
    },
    {
      id: "3",
      title: "Study Group Meeting",
      type: "meeting",
      dueDate: "2024-01-14",
      priority: "low",
    },
  ]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.school_id || !user?.id) {
        setError(t("dashboard.user_data_unavailable"));
        setLoading(false);
        return;
      }

      try {
        const response = await progressService.getDashboardData(
          user.school_id,
          user.id
        );
        console.log("Dashboard API response:", response); // Debug log

        if (
          response &&
          response.success &&
          response.data &&
          response.data.data
        ) {
          // Extract the dashboard data from the nested response structure
          const dashboardInfo: DashboardData = {
            overview: response.data.data.overview,
            recent_activity: response.data.data.recent_activity,
            ai_conversation_errors_summary:
              response.data.data.ai_conversation_errors_summary,
            recent_feedback_preview: response.data.data.recent_feedback_preview,
          };
          setDashboardData(dashboardInfo);
        } else {
          console.warn("Invalid dashboard response structure:", response);
          setError(t("dashboard.error_loading_dashboard"));
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setError(t("dashboard.error_loading_dashboard"));
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, t]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "text-red-600 bg-red-100";
      case "medium":
        return "text-yellow-600 bg-yellow-100";
      case "low":
        return "text-green-600 bg-green-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "in_progress":
        return <Clock className="h-4 w-4 text-blue-600" />;
      case "not_started":
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return t("time.just_now");
    if (diffDays === 1) return t("time.day_ago");
    if (diffDays < 7) return t("time.days_ago", { count: diffDays });
    return date.toLocaleDateString();
  };

  const handleActivityClick = (activity: any) => {
    router.push(`/${locale}/modules/${activity.module_id._id}`);
  };

  if (loading) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
        {/* Header Skeleton */}
        <div className="flex flex-col space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-5 w-96" />
        </div>

        {/* Stats Cards Skeleton */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card
              key={i}
              className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions Skeleton */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-6 w-28" />
            </div>
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center justify-center p-6 space-y-3 bg-gray-800 rounded-lg border border-gray-700"
                >
                  <Skeleton className="h-8 w-8 rounded-full bg-gray-700" />
                  <Skeleton className="h-4 w-24 bg-gray-700" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity Skeleton */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-6 w-32" />
            </div>
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <Skeleton className="h-4 w-4" />
                    <div className="flex-1 min-w-0">
                      <Skeleton className="h-4 w-48 mb-2" />
                      <Skeleton className="h-3 w-32 mb-1" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Skeleton className="w-16 h-2" />
                    <Skeleton className="h-3 w-8" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
        <div className="flex flex-col space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {t("common.error")}
          </h1>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("dashboard.welcome_back")} {user?.name}!
        </h1>
        <p className="text-muted-foreground">
          {t("dashboard.learning_progress")}
        </p>
      </div>

      {/* Stats Cards */}
      {dashboardData && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t("dashboard.total_modules")}
              </CardTitle>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-700">
                {dashboardData.overview?.completed_modules || 0}/
                {dashboardData.overview?.total_modules || 0}
              </div>
              <p className="text-xs text-blue-600">
                {Math.round(
                  ((dashboardData.overview?.completed_modules || 0) /
                    (dashboardData.overview?.total_modules || 1)) *
                    100
                )}
                % {t("dashboard.completed")}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t("dashboard.in_progress")}
              </CardTitle>
              <Clock className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">
                {dashboardData.overview?.in_progress_modules || 0}
              </div>
              <p className="text-xs text-green-600">
                {t("dashboard.modules_in_progress")}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t("dashboard.quiz_performance")}
              </CardTitle>
              <Award className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-700">
                {dashboardData.overview?.passed_quizzes || 0}/
                {dashboardData.overview?.total_quiz_attempts || 0}
              </div>
              <p className="text-xs text-purple-600">
                {t("dashboard.quizzes_passed")}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t("dashboard.average_progress")}
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-700">
                {dashboardData.overview?.average_progress || 0}%
              </div>
              <p className="text-xs text-orange-600">
                {t("dashboard.overall_progress")}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Actions */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Target className="h-5 w-5 text-gray-600" />
            {t("dashboard.quick_actions")}
          </CardTitle>
          <CardDescription className="text-gray-600">
            {t("dashboard.jump_into_learning")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button
              asChild
              className="h-auto p-6 flex-col space-y-3 bg-gray-800 hover:bg-gray-900 text-white border-0 shadow-md hover:shadow-lg transition-all duration-300"
            >
              <Link href={`/${locale}/modules`}>
                <Play className="h-8 w-8" />
                <span className="font-semibold">
                  {t("dashboard.continue_learning")}
                </span>
              </Link>
            </Button>
            <Button
              asChild
              className="h-auto p-6 flex-col space-y-3 bg-gray-800 hover:bg-gray-900 text-white border-0 shadow-md hover:shadow-lg transition-all duration-300"
            >
              <Link href={`/${locale}/learning-log`}>
                <FileText className="h-8 w-8" />
                <span className="font-semibold">
                  {t("dashboard.learning_log")}
                </span>
              </Link>
            </Button>
            <Button
              asChild
              className="h-auto p-6 flex-col space-y-3 bg-gray-800 hover:bg-gray-900 text-white border-0 shadow-md hover:shadow-lg transition-all duration-300"
            >
              <Link href={`/${locale}/my-quizzes`}>
                <HelpCircle className="h-8 w-8" />
                <span className="font-semibold">
                  {t("dashboard.my_quizzes")}
                </span>
              </Link>
            </Button>
            <Button
              asChild
              className="h-auto p-6 flex-col space-y-3 bg-gray-800 hover:bg-gray-900 text-white border-0 shadow-md hover:shadow-lg transition-all duration-300"
            >
              <Link href={`/${locale}/community?tab=discussions`}>
                <MessageSquare className="h-8 w-8" />
                <span className="font-semibold">
                  {t("dashboard.chat_community")}
                </span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      {dashboardData && dashboardData.recent_activity.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              {t("dashboard.recent_activity")}
            </CardTitle>
            <CardDescription>
              {t("dashboard.latest_learning_activities")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4">
              {dashboardData.recent_activity.slice(0, 5).map((activity) => (
                <div
                  key={activity._id}
                  onClick={() => handleActivityClick(activity)}
                  className="cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg gap-3 sm:gap-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                    <div className="flex-shrink-0 mt-1 sm:mt-0">
                      {getStatusIcon(activity.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {activity.module_id.title}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {activity.module_id.subject} •{" "}
                        {activity.progress_percentage}%{" "}
                        {t("dashboard.completed")}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {activity.chapters_completed}/{activity.total_chapters}{" "}
                        {t("modules.chapters")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <div className="w-12 sm:w-16 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${activity.progress_percentage}%` }}
                      ></div>
                    </div>
                    <span className="text-xs sm:text-sm text-gray-500 min-w-[2rem] text-right font-medium">
                      {activity.progress_percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* NEW: AI Conversation Errors Summary */}
      {dashboardData && dashboardData.ai_conversation_errors_summary && (
        <AIErrorsSummary
          errors={dashboardData.ai_conversation_errors_summary}
        />
      )}

      {/* NEW: Recent Feedback Preview */}
      {dashboardData && dashboardData.recent_feedback_preview && (
        <RecentFeedbackPreview
          feedback={dashboardData.recent_feedback_preview}
        />
      )}
    </div>
  );
}
