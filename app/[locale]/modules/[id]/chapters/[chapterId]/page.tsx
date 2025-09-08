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
import { PDFViewer } from "@/components/ui/pdf-viewer";
import { VideoViewer } from "@/components/ui/video-viewer";
import { PowerPointViewer } from "@/components/ui/powerpoint-viewer";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  FileText,
  Video,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  User,
  Calendar,
  Hash,
  Presentation,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  moduleService,
  type Chapter,
  type Bibliography,
} from "@/services/module.service";
import { useTranslation } from "react-i18next";
import { progressService } from "@/services/progress.service";
import { CHAPTER_STATUS } from "@/constants/status";
import { apiClient } from "@/lib/api";

export default function ChapterDetailPage() {
  const params = useParams();
  const { t } = useTranslation();
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [bibliography, setBibliography] = useState<Bibliography[]>([]);
  const [bibliographyLoading, setBibliographyLoading] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingComplete, setMarkingComplete] = useState(false);
  const [populatedAnchorPoints, setPopulatedAnchorPoints] = useState<{
    [key: string]: any[];
  }>({});

  // Track ongoing requests to prevent duplicates
  const chapterRequestRef = useRef<Promise<any> | null>(null);
  const bibliographyRequestRef = useRef<Promise<any> | null>(null);

  // Get anchor points from bibliography data (exclude completed quizzes)
  const getAnchorPoints = (bibliographyItem: Bibliography) => {
    const anchorPoints = bibliographyItem.anchor_points || [];

    // Filter out completed quizzes
    const incompleteAnchorPoints = anchorPoints.filter((anchorPoint: any) => {
      if (anchorPoint.student_attempt_status === "COMPLETED") {
        return false;
      }
      return true;
    });

    return incompleteAnchorPoints;
  };

  // Populate anchor points with quiz groups (exclude completed quizzes)
  const populateAnchorPoints = async (bibliographyItem: Bibliography) => {
    const anchorPoints = bibliographyItem.anchor_points || [];

    if (anchorPoints.length === 0) {
      return [];
    }

    try {
      // First filter out completed quizzes to avoid unnecessary API calls
      const incompleteAnchorPoints = anchorPoints.filter((anchorPoint: any) => {
        if (anchorPoint.student_attempt_status === "COMPLETED") {
          return false;
        }
        return true;
      });

      if (incompleteAnchorPoints.length === 0) {
        return [];
      }

      const populatedAnchorPoints = await Promise.all(
        incompleteAnchorPoints.map(async (anchorPoint: any) => {
          if (anchorPoint.quiz_group_id) {
            // Try to fetch the quiz group directly by ID
            try {
              const { getQuizGroupById } = await import(
                "@/services/quiz.service"
              );
              const directResponse = await getQuizGroupById(
                anchorPoint.quiz_group_id
              );

              if (directResponse.success && directResponse.data) {
                // Check if the quiz group has questions
                const quizGroup = directResponse.data;
                const hasQuestions =
                  quizGroup.quizzes || quizGroup.quiz || quizGroup.questions;

                if (hasQuestions && hasQuestions.length > 0) {
                  return {
                    ...anchorPoint,
                    quiz_group: quizGroup,
                  };
                } else {
                  // Try to fetch questions separately
                  try {
                    const questionsResponse = await apiClient.get(
                      `/quiz/groups/${anchorPoint.quiz_group_id}/questions`
                    );
                    if (questionsResponse.success && questionsResponse.data) {
                      return {
                        ...anchorPoint,
                        quiz_group: {
                          ...quizGroup,
                          quizzes: questionsResponse.data,
                        },
                      };
                    }
                  } catch (questionsError) {
                    console.error(
                      "Error fetching questions separately:",
                      questionsError
                    );
                  }
                }
              } else {
                console.log(
                  "Failed to fetch quiz group directly:",
                  directResponse.error
                );
              }
            } catch (error) {
              console.error("Error fetching quiz group directly:", error);
            }
          }
          return anchorPoint;
        })
      );

      // Store populated anchor points
      setPopulatedAnchorPoints((prev) => ({
        ...prev,
        [bibliographyItem._id]: populatedAnchorPoints,
      }));

      return populatedAnchorPoints;
    } catch (error) {
      console.error("Error fetching quiz groups for anchor points:", error);
    }

    return anchorPoints;
  };

  // Function to refresh bibliography and repopulate anchor points
  const refreshBibliography = async () => {
    if (!chapter || !chapter.module_id) return;

    try {
      setBibliographyLoading(true);

      const response = await moduleService.getBibliography(
        params.chapterId as string,
        chapter.module_id
      );

      if (response.success && response.data) {
        setBibliography(response.data.data);

        // Clear existing populated anchor points to force repopulation
        setPopulatedAnchorPoints({});

        // Wait for all anchor points to be populated before setting loading to false
        const anchorPointPromises = response.data.data
          .filter(
            (item: any) => item.anchor_points && item.anchor_points.length > 0
          )
          .map((item: any) => populateAnchorPoints(item));

        if (anchorPointPromises.length > 0) {
          await Promise.all(anchorPointPromises);
        }
      } else {
        console.error("Failed to refresh bibliography:", response.error);
      }
    } catch (err) {
      console.error("Error refreshing bibliography:", err);
    } finally {
      setBibliographyLoading(false);
    }
  };

  // Move fetchChapter out of useEffect so it can be called after marking complete
  const fetchChapter = async () => {
    if (!params.chapterId) return;

    // If there's already a request for this chapter, wait for it
    if (chapterRequestRef.current) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Create the request and store the promise
      chapterRequestRef.current = moduleService.getChapterById(
        params.chapterId as string
      );

      const response = await chapterRequestRef.current;

      if (response.success && response.data) {
        const chapterData = response.data.data;
        setChapter(chapterData);

        // Save chapter data to localStorage for breadcrumb
        localStorage.setItem(
          "currentChapter",
          JSON.stringify({
            id: chapterData._id,
            title: chapterData.title,
            description: chapterData.description,
            sequence: chapterData.sequence,
          })
        );

        // Trigger breadcrumb refresh by dispatching a custom event
        window.dispatchEvent(new CustomEvent("breadcrumb-update"));

        // If chapter status is NOT_STARTED, call the progress API to start it (fire-and-forget)
        if (chapterData.status === CHAPTER_STATUS.NOT_STARTED) {
          progressService
            .startChapter(chapterData._id)
            .then((res) => {
              if (res.success) {
                console.log("Chapter progress started successfully");
                // Optionally update UI if you want, or just ignore
              } else {
                console.error("Failed to start chapter progress:", res.error);
              }
            })
            .catch((err) => {
              console.error("Error starting chapter progress:", err);
            });
          // Do NOT await, do NOT setChapter here
        }
      } else {
        setError(response.error || "Failed to fetch chapter");
      }
    } catch (err) {
      setError("An error occurred while fetching the chapter");
      console.error("Error fetching chapter:", err);
    } finally {
      setLoading(false);
      chapterRequestRef.current = null;
    }
  };

  useEffect(() => {
    fetchChapter();
    // Cleanup function
    return () => {
      chapterRequestRef.current = null;
    };
  }, [params.chapterId]);

  // Fetch bibliography after chapter is loaded
  useEffect(() => {
    if (chapter && chapter.module_id) {
      const fetchBibliography = async () => {
        // If there's already a request for this bibliography, wait for it
        if (bibliographyRequestRef.current) {
          return;
        }

        try {
          setBibliographyLoading(true);

          // Create the request and store the promise
          bibliographyRequestRef.current = moduleService.getBibliography(
            params.chapterId as string,
            chapter.module_id
          );

          const response = await bibliographyRequestRef.current;

          if (response.success && response.data) {
            setBibliography(response.data.data);

            // Wait for all anchor points to be populated before setting loading to false
            const anchorPointPromises = response.data.data
              .filter(
                (item: any) =>
                  item.anchor_points && item.anchor_points.length > 0
              )
              .map((item: any) => populateAnchorPoints(item));

            if (anchorPointPromises.length > 0) {
              await Promise.all(anchorPointPromises);
            }
          } else {
            console.error("Failed to fetch bibliography:", response.error);
          }
        } catch (err) {
          console.error("Error fetching bibliography:", err);
        } finally {
          setBibliographyLoading(false);
          bibliographyRequestRef.current = null;
        }
      };

      fetchBibliography();

      // Cleanup function
      return () => {
        bibliographyRequestRef.current = null;
      };
    }
  }, [chapter, params.chapterId]);

  const handleBookmark = () => {
    setIsBookmarked(!isBookmarked);
  };

  const handleVideoToggle = () => {
    setIsPlaying(!isPlaying);
  };

  const handleMarkComplete = async () => {
    if (chapter) {
      setMarkingComplete(true);
      try {
        const res = await progressService.completeChapter(chapter._id);
        if (res.success) {
          // Re-fetch chapter data to update status
          await fetchChapter();
        } else {
          console.error("Failed to mark chapter as complete:", res.error);
        }
      } catch (err) {
        console.error("Error marking chapter as complete:", err);
      } finally {
        setMarkingComplete(false);
      }
    }
  };

  const getFullUrl = (path: string) => {
    if (process.env.NEXT_PUBLIC_NODE_ENV === "production") {
      return path;
    }
    // Convert relative path to full URL using environment variable
    const baseUrl =
      process.env.NEXT_PUBLIC_FRONT_URL ||
      "https://api.ai-professor.websitetestingbox.com";
    return `${baseUrl}/${path}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Main Content Skeleton */}
            <div className="lg:col-span-3">
              {/* Chapter Header Skeleton */}
              <Card className="mb-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <Skeleton className="w-32 h-8 rounded" />
                      <div>
                        <Skeleton className="w-80 h-8 mb-2 rounded" />
                        <Skeleton className="w-56 h-5 rounded" />
                      </div>
                    </div>
                    <Skeleton className="w-20 h-6 rounded" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-6">
                    <Skeleton className="w-24 h-4 rounded" />
                    <Skeleton className="w-20 h-4 rounded" />
                    <Skeleton className="w-32 h-4 rounded" />
                  </div>
                </CardContent>
              </Card>

              {/* Bibliography Skeleton */}
              <Card className="mb-6">
                <CardHeader>
                  <Skeleton className="w-48 h-6 mb-2 rounded" />
                  <Skeleton className="w-64 h-4 rounded" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="space-y-2">
                        <Skeleton className="w-full h-32 rounded" />
                        <div className="flex items-center justify-between">
                          <Skeleton className="w-32 h-4 rounded" />
                          <div className="flex space-x-2">
                            <Skeleton className="w-8 h-8 rounded" />
                            <Skeleton className="w-8 h-8 rounded" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Chapter Content Skeleton */}
              <Card className="mb-6">
                <CardHeader>
                  <Skeleton className="w-40 h-6 rounded" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Skeleton className="w-full h-6 rounded" />
                    <Skeleton className="w-3/4 h-4 rounded" />
                    <Skeleton className="w-full h-4 rounded" />
                    <Skeleton className="w-2/3 h-4 rounded" />
                    <Skeleton className="w-full h-4 rounded" />
                    <Skeleton className="w-4/5 h-4 rounded" />
                  </div>
                </CardContent>
              </Card>

              {/* Navigation Skeleton */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="w-32 h-10 rounded" />
                    <div className="flex items-center space-x-2">
                      <Skeleton className="w-40 h-10 rounded" />
                      <Skeleton className="w-24 h-10 rounded" />
                    </div>
                    <Skeleton className="w-32 h-10 rounded" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar Skeleton */}
            <div className="lg:col-span-1">
              <div className="sticky top-6 space-y-6">
                <Card>
                  <CardHeader>
                    <Skeleton className="w-32 h-6 rounded" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <Skeleton className="w-16 h-8 mx-auto mb-2 rounded" />
                      <Skeleton className="w-20 h-4 mx-auto rounded" />
                    </div>
                    <div className="text-center">
                      <Skeleton className="w-24 h-6 mx-auto mb-2 rounded" />
                      <Skeleton className="w-16 h-4 mx-auto rounded" />
                    </div>
                    <div className="text-center">
                      <Skeleton className="w-20 h-4 mx-auto mb-2 rounded" />
                      <Skeleton className="w-16 h-3 mx-auto rounded" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <FileText className="w-16 h-16 mx-auto mb-4" />
          </div>
          <h2 className="text-xl font-semibold mb-2">
            {t("module_pages.error_loading_chapter")}
          </h2>
          <p className="text-gray-600 mb-4">
            {error || t("module_pages.chapter_not_found")}
          </p>
          <Button asChild>
            <Link href={`/${params.locale}/modules/${params.id}`}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("module_pages.back_to_module")}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="px-2 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Chapter Header */}
            <Card className="mb-6">
              <CardHeader className="sm:p-6 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
                    <Button
                      variant="ghost"
                      asChild
                      className="w-full sm:w-auto justify-start"
                    >
                      <Link href={`/${params.locale}/modules/${params.id}`}>
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        {t("module_pages.back_to_module")}
                      </Link>
                    </Button>
                    <div className="w-full sm:w-auto">
                      <CardTitle className="text-xl sm:text-2xl">
                        {chapter.title}
                      </CardTitle>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="sm:p-6 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-sm text-gray-600">
                  <span className="flex items-center w-full sm:w-auto">
                    <User className="w-4 h-4 mr-1" />
                    {t("module_pages.created_by")}{" "}
                    {chapter.created_by_user.first_name}
                  </span>
                  <span className="flex items-center w-full sm:w-auto">
                    <Hash className="w-4 h-4 mr-1" />
                    {t("module_pages.chapter")} {chapter.sequence}
                  </span>
                  <span className="flex items-center w-full sm:w-auto">
                    <Calendar className="w-4 h-4 mr-1" />
                    {formatDate(chapter.created_at)}
                  </span>
                  {chapter.hasVideo && (
                    <span className="flex items-center w-full sm:w-auto">
                      <Video className="w-4 h-4 mr-1" />
                      {t("module_pages.video")}
                    </span>
                  )}
                  {chapter.hasPdf && (
                    <span className="flex items-center w-full sm:w-auto">
                      <BookOpen className="w-4 h-4 mr-1" />
                      {t("module_pages.pdf")}
                    </span>
                  )}
                  {chapter.hasPpt && (
                    <span className="flex items-center w-full sm:w-auto">
                      <Presentation className="w-4 h-4 mr-1" />
                      {t("module_pages.powerpoint")}
                    </span>
                  )}
                  {chapter.hasQuiz && (
                    <span className="flex items-center w-full sm:w-auto">
                      <FileText className="w-4 h-4 mr-1" />
                      {t("module_pages.quiz_available")}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Chapter Content */}
            <Card className="mb-6">
              <CardHeader className="sm:p-6 p-4">
                <CardTitle>
                  {t("module_pages.introduction_to", { title: chapter.title })}
                </CardTitle>
              </CardHeader>
              <CardContent className="sm:p-6 p-4">
                <div className="prose max-w-none">
                  {chapter.description?.split("\n").map((line, index) => (
                    <p key={index} className="mt-4">
                      {line}
                    </p>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Bibliography Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="w-5 h-5 mr-2" />
                  {t("module_pages.bibliography_resources")}
                </CardTitle>
                <CardDescription>
                  {t("module_pages.additional_learning_materials")}
                </CardDescription>
              </CardHeader>
              <CardContent className="sm:p-6 p-2">
                {bibliographyLoading ? (
                  <div className="space-y-6">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="space-y-4">
                        {/* Bibliography Item Skeleton */}
                        <Card className="border border-gray-200">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <Skeleton className="w-10 h-10 rounded-lg" />
                                <div className="space-y-2">
                                  <Skeleton className="w-48 h-5 rounded" />
                                  <Skeleton className="w-32 h-4 rounded" />
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Skeleton className="w-16 h-6 rounded" />
                                <Skeleton className="w-8 h-8 rounded" />
                                <Skeleton className="w-8 h-8 rounded" />
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="p-0">
                            <Skeleton className="w-full h-[600px] rounded-b-lg" />
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                  </div>
                ) : bibliography.length > 0 ? (
                  <div className="space-y-6 dsadad">
                    {bibliography.map((item) => (
                      <div key={item._id}>
                        {item.type === "PDF" ? (
                          <PDFViewer
                            description={item.description}
                            pdfUrl={getFullUrl(item.path)}
                            anchorPoints={
                              populatedAnchorPoints[item._id] ||
                              getAnchorPoints(item)
                            }
                            title={item.title}
                            className="mb-4"
                            onQuizComplete={refreshBibliography}
                          />
                        ) : item.type === "VIDEO" ? (
                          <VideoViewer
                            videoUrl={getFullUrl(item.path)}
                            anchorPoints={
                              populatedAnchorPoints[item._id] ||
                              getAnchorPoints(item)
                            }
                            onQuizComplete={refreshBibliography}
                            title={item.title}
                            description={item.description}
                            className="mb-4"
                          />
                        ) : item.type === "POWERPOINT" ? (
                          <PowerPointViewer
                            powerpointUrl={getFullUrl(item.path)}
                            anchorPoints={
                              populatedAnchorPoints[item._id] ||
                              getAnchorPoints(item)
                            }
                            title={item.title}
                            description={item.description}
                            className="mb-4"
                            onQuizComplete={refreshBibliography}
                          />
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">
                      {t("module_pages.no_bibliography_available")}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Navigation */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
                  {/* Left Section - Previous Chapter */}
                  <div className="w-full sm:w-auto">
                    {chapter.previous_chapter_id ? (
                      <Button
                        variant="outline"
                        asChild
                        className="w-full sm:w-auto"
                      >
                        <Link
                          href={`/${params.locale}/modules/${params.id}/chapters/${chapter.previous_chapter_id}`}
                          onClick={() => {
                            localStorage.removeItem("currentChapter");
                          }}
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          {t("module_pages.previous_chapter")}
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        disabled
                        variant="outline"
                        className="w-full sm:w-auto"
                      >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        {t("module_pages.previous_chapter")}
                      </Button>
                    )}
                  </div>

                  {/* Center Section - Mark as Complete or Quiz */}
                  <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 w-full sm:w-auto">
                    {chapter.status !== CHAPTER_STATUS.COMPLETED && (
                      <Button
                        onClick={handleMarkComplete}
                        disabled={markingComplete}
                        className="w-full sm:w-auto"
                      >
                        {markingComplete ? (
                          <>
                            <span className="animate-spin mr-2 w-4 h-4 border-2 border-t-transparent border-white rounded-full inline-block" />
                            {t("module_pages.marking")}
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            {t("module_pages.mark_as_complete")}
                          </>
                        )}
                      </Button>
                    )}
                    {chapter.hasQuiz &&
                      chapter.status === CHAPTER_STATUS.COMPLETED &&
                      (chapter.chapter_quiz_completed === false &&
                      chapter.needs_quiz_retake === false ? (
                        <Button asChild className="w-full sm:w-auto">
                          <Link
                            href={`/${params.locale}/modules/${params.id}/chapters/${chapter._id}/quiz`}
                          >
                            {t("module_pages.take_quiz")}
                            <ArrowRight className="w-4 h-4 ml-2" />
                          </Link>
                        </Button>
                      ) : chapter.needs_quiz_retake === true ? (
                        <Button asChild className="w-full sm:w-auto">
                          <Link
                            href={`/${params.locale}/modules/${params.id}/chapters/${chapter._id}/quiz`}
                          >
                            {t("module_pages.retake_quiz")}
                            <ArrowRight className="w-4 h-4 ml-2" />
                          </Link>
                        </Button>
                      ) : (
                        <p>{t("module_pages.quiz_already_completed")}</p>
                      ))}
                  </div>

                  {/* Right Section - Next Chapter */}
                  <div className="w-full sm:w-auto">
                    {chapter.next_chapter_id ? (
                      <Button asChild className="w-full sm:w-auto">
                        <Link
                          href={`/${params.locale}/modules/${params.id}/chapters/${chapter.next_chapter_id}`}
                          onClick={() => {
                            localStorage.removeItem("currentChapter");
                          }}
                        >
                          {t("module_pages.next_chapter")}
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        disabled
                        variant="outline"
                        className="w-full sm:w-auto"
                      >
                        {t("module_pages.next_chapter")}
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-6">
              {/* Chapter Details */}
              <Card className="w-full">
                <CardHeader>
                  <CardTitle>{t("module_pages.chapter_details")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center w-full">
                    <Badge
                      variant="outline"
                      className="text-blue-600 border-blue-200"
                    >
                      <Hash className="w-3 h-3 mr-1" />
                      {t("module_pages.chapter")} {chapter.sequence}
                    </Badge>
                  </div>

                  {(chapter.bibliography_count || 0) > 0 && (
                    <div className="text-center w-full">
                      <Badge
                        variant="outline"
                        className="text-green-600 border-green-200"
                      >
                        <BookOpen className="w-3 h-3 mr-1" />
                        {chapter.bibliography_count}{" "}
                        {t("module_pages.bibliography")}
                      </Badge>
                    </div>
                  )}

                  {(chapter.quiz_count || 0) > 0 && (
                    <div className="text-center w-full">
                      <Badge
                        variant="outline"
                        className="text-purple-600 border-purple-200"
                      >
                        <FileText className="w-3 h-3 mr-1" />
                        {chapter.quiz_count} {t("module_pages.quiz_available")}
                      </Badge>
                    </div>
                  )}

                  {chapter.hasVideo && (
                    <div className="text-center w-full">
                      <Badge
                        variant="outline"
                        className="text-red-600 border-red-200"
                      >
                        <Video className="w-3 h-3 mr-1" />
                        {t("module_pages.video_available")}
                      </Badge>
                    </div>
                  )}

                  {chapter.hasPdf && (
                    <div className="text-center w-full">
                      <Badge
                        variant="outline"
                        className="text-orange-600 border-orange-200"
                      >
                        <FileText className="w-3 h-3 mr-1" />
                        {t("module_pages.pdf_available")}
                      </Badge>
                    </div>
                  )}

                  {chapter.hasPpt && (
                    <div className="text-center w-full">
                      <Badge
                        variant="outline"
                        className="text-orange-600 border-orange-200"
                      >
                        <Presentation className="w-3 h-3 mr-1" />
                        {t("module_pages.powerpoint_available")}
                      </Badge>
                    </div>
                  )}

                  <div className="text-center pt-4 border-t w-full">
                    <p className="text-sm text-gray-600 mb-1">
                      {t("module_pages.created_by")}
                    </p>
                    <p className="font-medium">
                      {chapter.created_by_user.first_name}
                    </p>
                  </div>

                  <div className="text-center w-full">
                    <p className="text-sm text-gray-600 mb-1">
                      {t("module_pages.created_on")}
                    </p>
                    <p className="text-sm font-medium">
                      {formatDate(chapter.created_at)}
                    </p>
                  </div>

                  <div className="text-center w-full">
                    <p className="text-sm text-gray-600 mb-1">
                      {t("module_pages.last_updated")}
                    </p>
                    <p className="text-sm font-medium">
                      {formatDate(chapter.updated_at)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
