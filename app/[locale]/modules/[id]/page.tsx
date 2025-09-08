"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Play,
  FileText,
  Video,
  ArrowLeft,
  CheckCircle,
  Lock,
  Brain,
  ChevronRight,
  Presentation,
  Home,
  Star,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { moduleService } from "@/services/module.service";
import { useTranslation } from "react-i18next";
import { progressService } from "@/services/progress.service";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatDuration,
  getDifficultyColor,
  toCamelCaseLabel,
} from "@/lib/utils";
import {
  learningLogService,
  ModuleFeedback,
} from "@/services/learning-log.service";

interface Chapter {
  _id: string;
  module_id: string;
  title: string;
  description: string;
  sequence: number;
  created_by: string;
  created_by_role: string;
  created_at: string;
  updated_at: string;
  hasVideo: boolean;
  hasPpt: boolean;
  hasPdf: boolean;
  hasQuiz: boolean;
  bibliography_count: number;
  quiz_count: number;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  chapter_quiz_completed: boolean;
  quiz_attempt_count: number;
  needs_quiz_retake: boolean;
  is_locked: boolean;
  locked_reason?: string;
  previous_chapter_id?: string | null;
  next_chapter_id?: string | null;
  created_by_user: {
    _id: string;
    email: string;
    first_name: string;
    last_name: string;
  };
}

interface ModuleContent {
  _id: string;
  title: string;
  description: string;
  category: string;
  progress?: number;
  progressData?: {
    status: string;
    progress_percentage: number;
    chapters_completed: number;
    total_chapters: number;
    module_quiz_completed: boolean;
    started_at?: string;
    last_accessed_at?: string;
  };
  duration?: number;
  difficulty: string;
  status?: string;
  rating?: number;
  enrolledStudents?: number;
  chapters: Chapter[];
  hasAIChat?: boolean;
}

export default function ModuleDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const [module, setModule] = useState<ModuleContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalChapters, settotalChapters] = useState(0);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [chaptersLoading, setChaptersLoading] = useState(true);
  const [moduleFeedback, setModuleFeedback] = useState<ModuleFeedback | null>(
    null
  );
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const moduleId = params.id as string;

  // Get title from URL params if available
  const titleFromUrl = searchParams.get("title");

  // Get module data from localStorage
  const getModuleFromStorage = () => {
    try {
      const stored = localStorage.getItem("currentModule");
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error("Error reading from localStorage:", error);
      return null;
    }
  };

  const storedModule = getModuleFromStorage();

  useEffect(() => {
    setLoading(true);
    moduleService
      .getModuleById(moduleId)
      .then((res) => {
        if (res.success && res.data) {
          const moduleData = res.data.data;
          // Transform the progress data if it exists
          if (moduleData.progress && typeof moduleData.progress === "object") {
            moduleData.progressData = {
              status: moduleData.progress.status,
              progress_percentage: moduleData.progress.progress_percentage,
              chapters_completed: moduleData.progress.chapters_completed,
              total_chapters: moduleData.progress.total_chapters,
              module_quiz_completed: moduleData.progress.module_quiz_completed,
              started_at: moduleData.progress.started_at,
              last_accessed_at: moduleData.progress.last_accessed_at,
            };
            moduleData.progress =
              moduleData.progressData.progress_percentage || 0;

            // If module status is NOT_STARTED, call the start module API (fire-and-forget)
            if (moduleData.progressData.status === "NOT_STARTED") {
              console.log(
                "Module status is NOT_STARTED, starting module (background)..."
              );
              progressService
                .startModule(moduleData._id)
                .then((res) => {
                  if (res.success) {
                    console.log("Module started successfully");
                    // Optionally update UI if you want, or just ignore
                  } else {
                    console.error("Failed to start module:", res.error);
                  }
                })
                .catch((err) => {
                  console.error("Error starting module:", err);
                });
              // Do NOT await, do NOT update moduleData here
            }
          }

          // Save module data to localStorage for breadcrumb
          localStorage.setItem(
            "currentModule",
            JSON.stringify({
              id: moduleData._id,
              title: moduleData.title,
              description: moduleData.description,
              difficulty: moduleData.difficulty,
            })
          );

          // Trigger breadcrumb refresh by dispatching a custom event
          window.dispatchEvent(new CustomEvent("breadcrumb-update"));

          setModule(moduleData);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
    // Fetch chapters for this module using moduleService
    setChaptersLoading(true);
    moduleService
      .getChapters({ page: 1, limit: 10, module_id: moduleId })
      .then((res) => {
        if (res.success && res.data) {
          setChapters(res.data.data || []);
          settotalChapters(res.data.pagination_data.total || 0);
        }
        setChaptersLoading(false);
      })
      .catch(() => setChaptersLoading(false));

    // Fetch module feedback
    setFeedbackLoading(true);
    learningLogService
      .getModuleFeedback(moduleId)
      .then((res) => {
        if (res.success && res.data) {
          setModuleFeedback(res.data);
        }
        setFeedbackLoading(false);
      })
      .catch(() => setFeedbackLoading(false));
  }, [moduleId]);

  const getChapterStatus = (chapter: Chapter) => {
    if (chapter.status === "COMPLETED") return "completed";
    if (chapter.is_locked) return "locked";
    return "available";
  };

  const getChapterIcon = (chapter: Chapter) => {
    if (chapter.status === "COMPLETED")
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (chapter.is_locked) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="cursor-help">
                <Lock className="w-5 h-5 text-gray-400" />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">
                {chapter.locked_reason || "This chapter is locked"}
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    return <Play className="w-5 h-5 text-blue-500" />;
  };

  const getDisplayDifficulty = (apiDifficulty: string) => {
    switch (apiDifficulty.toUpperCase()) {
      case "BEGINNER":
        return t("module_pages.filter_options.beginner");
      case "INTERMEDIATE":
        return t("module_pages.filter_options.intermediate");
      case "ADVANCED":
        return t("module_pages.filter_options.advanced");
      default:
        return apiDifficulty.charAt(0) + apiDifficulty.slice(1).toLowerCase();
    }
  };

  if (loading || !module) {
    return (
      <div className="min-h-screen bg-white">
        {/* Header Skeleton */}
        <div className="bg-white shadow-sm border-b">
          <div className="px-2 sm:px-4 md:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3 sm:py-4">
              <div className="flex items-center space-x-2 sm:space-x-4">
                <Skeleton className="w-24 sm:w-32 h-6 sm:h-8 rounded" />
                <div>
                  <Skeleton className="w-48 sm:w-80 h-6 sm:h-8 mb-2 rounded" />
                  <Skeleton className="w-32 sm:w-56 h-4 sm:h-5 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-2 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {/* Main Content Skeleton */}
            <div className="lg:col-span-3">
              {/* Module Progress Skeleton */}
              <Card className="mb-6">
                <CardHeader>
                  <Skeleton className="w-40 h-6 mb-2 rounded" />
                  <Skeleton className="w-full h-5 mb-2 rounded" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Skeleton className="w-full h-3 mb-2 rounded" />
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <Skeleton className="h-8 w-16 mx-auto rounded" />
                      <Skeleton className="h-8 w-16 mx-auto rounded" />
                      <Skeleton className="h-8 w-16 mx-auto rounded" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Chapters List Skeleton */}
              <div className="space-y-4">
                <Skeleton className="w-40 h-6 mb-2 rounded" />
                {[...Array(3)].map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 w-full">
                          <Skeleton className="w-5 h-5 rounded-full" />
                          <div className="flex-1">
                            <Skeleton className="w-48 h-5 mb-2 rounded" />
                            <Skeleton className="w-64 h-4 mb-2 rounded" />
                            <div className="flex space-x-4">
                              <Skeleton className="w-16 h-4 rounded" />
                              <Skeleton className="w-12 h-4 rounded" />
                              <Skeleton className="w-12 h-4 rounded" />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <Skeleton className="w-16 h-4 rounded" />
                          <Skeleton className="w-20 h-8 rounded" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
            {/* Sidebar Skeleton */}
            <div className="lg:col-span-1">
              <div className="sticky top-6 space-y-6">
                <Skeleton className="h-40 w-full rounded" />
                <Skeleton className="h-24 w-full rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="flex-1 space-y-2 px-2 sm:px-4 md:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 sm:py-4 gap-3 sm:gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <Button
                variant="ghost"
                asChild
                className="text-xs sm:text-sm w-full sm:w-auto justify-start"
              >
                <Link href={`/${params.locale}/modules`}>
                  <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  {t("module_pages.back_to_modules")}
                </Link>
              </Button>
              <div className="w-full sm:w-auto">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                  {module?.title || t("module_pages.module_details")}
                </h1>
                <p className="text-xs sm:text-sm text-gray-600">
                  {module.category} • {getDisplayDifficulty(module.difficulty)}{" "}
                  • {totalChapters || 0} {t("module_pages.chapters")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-4 sm:space-y-6 p-2 sm:p-4 md:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {/* Main Content - Chapters */}
          <div className="lg:col-span-3">
            <Card className="mb-4 sm:mb-6">
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-base sm:text-lg">
                  {t("module_pages.module_progress")}
                </CardTitle>
                <CardDescription
                  className="text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: module.description.replace(/\n/g, "<br />"),
                  }}
                />
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs sm:text-sm font-medium">
                      {t("module_pages.overall_progress")}
                    </span>
                    <span className="text-xs sm:text-sm text-gray-600">
                      {module.progress || 0}%
                    </span>
                  </div>
                  <Progress value={module.progress || 0} className="h-2" />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
                  <div>
                    <div className="text-lg sm:text-2xl font-bold text-blue-600">
                      {chapters?.filter((c) => c.status === "COMPLETED").length}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">
                      {t("module_pages.completed")}
                    </div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-2xl font-bold text-green-600">
                      {totalChapters}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">
                      {t("module_pages.total_chapters")}
                    </div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-2xl font-bold text-orange-600">
                      {chapters?.filter(
                        (c) => c.chapter_quiz_completed === true
                      ).length || 0}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">
                      {t("module_pages.quizzes_completed")}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Chapters List */}
            <div className="space-y-3 sm:space-y-4">
              <h2 className="text-lg sm:text-xl font-semibold">
                {t("module_pages.chapters")}
              </h2>
              {/* Chapter links: use module._id instead of module.id for all links */}
              {(chaptersLoading ? Array(3).fill(null) : chapters).map(
                (chapter, index) =>
                  chaptersLoading ? (
                    <Card key={index}>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4 w-full">
                            <Skeleton className="w-5 h-5 rounded-full" />
                            <div className="flex-1">
                              <Skeleton className="w-48 h-5 mb-2 rounded" />
                              <Skeleton className="w-64 h-4 mb-2 rounded" />
                              <div className="flex space-x-4">
                                <Skeleton className="w-16 h-4 rounded" />
                                <Skeleton className="w-12 h-4 rounded" />
                                <Skeleton className="w-12 h-4 rounded" />
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <Skeleton className="w-16 h-4 rounded" />
                            <Skeleton className="w-20 h-8 rounded" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card
                      key={chapter._id}
                      className={`transition-all duration-200 hover:shadow-md
                      ${
                        getChapterStatus(chapter) === "completed"
                          ? "border-green-200 bg-green-50"
                          : ""
                      }
                      ${
                        getChapterStatus(chapter) === "locked"
                          ? "border-gray-200 bg-gray-50"
                          : ""
                      }
                      ${
                        getChapterStatus(chapter) === "available"
                          ? "border-blue-200 bg-blue-50"
                          : ""
                      }
                    `}
                    >
                      <CardContent className="p-3 sm:p-6">
                        <div className="space-y-3 sm:space-y-4">
                          {/* Title and Icon Row */}
                          <div className="flex items-start space-x-3 sm:space-x-4">
                            {getChapterIcon(chapter)}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900 text-sm sm:text-base leading-tight">
                                {chapter.title}
                              </h3>
                              <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
                                {chapter.description}
                              </p>
                            </div>
                          </div>

                          {/* Badges Row */}
                          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                            {chapter.hasVideo && (
                              <Badge variant="secondary" className="text-xs">
                                <Video className="w-3 h-3 mr-1" />
                                {t("module_pages.video")}
                              </Badge>
                            )}
                            {chapter.hasPdf && (
                              <Badge variant="secondary" className="text-xs">
                                <FileText className="w-3 h-3 mr-1" />
                                {t("module_pages.pdf")}
                              </Badge>
                            )}
                            {chapter.hasPpt && (
                              <Badge variant="secondary" className="text-xs">
                                <Presentation className="w-3 h-3 mr-1" />
                                {t("module_pages.powerpoint")}
                              </Badge>
                            )}
                            {chapter.hasQuiz && (
                              <Badge variant="secondary" className="text-xs">
                                <Brain className="w-3 h-3 mr-1" />
                                {t("module_pages.quiz_available")}
                              </Badge>
                            )}
                          </div>

                          {/* Button Row */}
                          <div className="flex justify-end sm:justify-end">
                            {!chapter.is_locked && (
                              <Button
                                variant={
                                  getChapterStatus(chapter) === "completed"
                                    ? "outline"
                                    : "default"
                                }
                                size="sm"
                                disabled={chapter.is_locked}
                                asChild
                                className="w-full sm:w-auto text-xs sm:text-sm whitespace-nowrap"
                              >
                                <Link
                                  href={`/${params.locale}/modules/${module._id}/chapters/${chapter._id}`}
                                  onClick={() => {
                                    // Store chapter data in localStorage
                                    localStorage.setItem(
                                      "currentChapter",
                                      JSON.stringify({
                                        id: chapter._id,
                                        title: chapter.title,
                                        description: chapter.description,
                                        sequence: chapter.sequence,
                                      })
                                    );
                                  }}
                                >
                                  {getChapterStatus(chapter) === "completed"
                                    ? t("module_pages.review")
                                    : t("module_pages.start")}
                                  <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 ml-1" />
                                </Link>
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-4 sm:space-y-6">
              {/* Module Info */}
              <Card className="w-full">
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="text-sm sm:text-base">
                    {t("module_pages.module_information")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-2 justify-between w-full">
                    <span className="text-xs sm:text-sm text-gray-600">
                      {t("module_pages.difficulty")}
                    </span>
                    <Badge
                      className={`${getDifficultyColor(
                        module.difficulty
                      )} text-xs`}
                    >
                      {getDisplayDifficulty(module.difficulty)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 justify-between w-full">
                    <span className="text-xs sm:text-sm text-gray-600">
                      {t("module_pages.duration")}
                    </span>
                    <span className="text-xs sm:text-sm font-medium">
                      {formatDuration(module.duration ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 justify-between w-full">
                    <span className="text-xs sm:text-sm text-gray-600">
                      {t("module_pages.category")}
                    </span>
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {module.category}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Module Quiz Button - Show when all chapters are completed */}
              {!chaptersLoading &&
                chapters.length > 0 &&
                chapters.every((chapter) => chapter.status === "COMPLETED") &&
                module.progressData?.module_quiz_completed === false && (
                  <Card className="border-green-200 bg-green-50">
                    <CardHeader className="pb-3 sm:pb-6">
                      <CardTitle className="flex items-center text-green-800 text-sm sm:text-base">
                        <Brain className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
                        {t("module_pages.module_quiz")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs sm:text-sm text-green-700 mb-3 sm:mb-4">
                        {t("module_pages.all_chapters_completed")}
                      </p>
                      <Button
                        className="w-full bg-green-600 hover:bg-green-700 text-xs sm:text-sm"
                        asChild
                      >
                        <Link
                          href={`/${params.locale}/modules/${module._id}/chapters/chapter/quiz`}
                          onClick={() => {
                            localStorage.removeItem("currentChapter");
                          }}
                        >
                          {t("module_pages.take_module_quiz")}
                          <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 ml-1 sm:ml-2" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                )}

              {/* AI Practice Section */}
              <Card className="mt-6 sm:mt-8">
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="flex items-center text-sm sm:text-base">
                    {t("module_pages.ai_practice_session")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="flex flex-col text-xs sm:text-sm leading-relaxed">
                    {t("module_pages.practice_therapeutic_skills")}
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 sm:mt-4 text-xs sm:text-sm whitespace-nowrap"
                      asChild
                    >
                      <Link
                        href={`/${params.locale}/modules/${module._id}/ai-practice`}
                      >
                        {t("module_pages.start_chat")}
                      </Link>
                    </Button>
                  </CardDescription>
                </CardContent>
              </Card>

              {/* Module Feedback Section - Only show if there's feedback */}
              {!feedbackLoading &&
                moduleFeedback &&
                moduleFeedback.total_feedback_count > 0 && (
                  <Card className="mt-6 sm:mt-8">
                    <CardHeader className="pb-3 sm:pb-6">
                      <CardTitle className="flex items-center text-sm sm:text-base">
                        <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
                        {t("module_pages.module_feedback") || "Module Feedback"}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {/* Average Rating */}
                        <div className="flex items-center justify-between">
                          <span className="text-xs sm:text-sm text-gray-600">
                            {t("module_pages.average_rating")}
                          </span>
                          <div className="flex items-center space-x-1">
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            <span className="text-xs sm:text-sm font-medium">
                              {moduleFeedback.average_rating}/5 (
                              {moduleFeedback.total_feedback_count | 0})
                            </span>
                          </div>
                        </div>

                        {/* Feedback List */}
                        <div className="space-y-3 ">
                          {moduleFeedback.feedback_list
                            .slice(0, 3)
                            .map((feedback) => (
                              <div
                                key={feedback._id}
                                className="p-2 bg-gray-50 rounded-lg"
                              >
                                <div className="flex items-start space-x-2">
                                  <div className="flex-shrink-0">
                                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                      <span className="text-xs font-medium text-blue-600">
                                        {feedback.reviewer_info.first_name.charAt(
                                          0
                                        )}
                                        {feedback.reviewer_info.last_name.charAt(
                                          0
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center space-x-1 mb-1">
                                      <span className="text-xs font-medium text-gray-900">
                                        {feedback.reviewer_info.first_name}{" "}
                                        {feedback.reviewer_info.last_name}
                                      </span>
                                    </div>
                                    <div className="flex items-center space-x-1 mb-1">
                                      {[...Array(5)].map((_, i) => (
                                        <Star
                                          key={i}
                                          className={`w-3 h-3 ${
                                            i < feedback.rating
                                              ? "text-yellow-500 fill-current"
                                              : "text-gray-300"
                                          }`}
                                        />
                                      ))}
                                    </div>
                                    <p className="text-xs text-gray-600 line-clamp-2">
                                      {feedback.feedback}
                                    </p>
                                    <span className="text-xs text-gray-400">
                                      {new Date(
                                        feedback.created_at
                                      ).toLocaleDateString()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>

                        {moduleFeedback.total_feedback_count > 3 && (
                          <div className="text-center">
                            <span className="text-xs text-gray-500">
                              +{moduleFeedback.total_feedback_count - 3}{" "}
                              {t("module_pages.more_reviews")}
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
