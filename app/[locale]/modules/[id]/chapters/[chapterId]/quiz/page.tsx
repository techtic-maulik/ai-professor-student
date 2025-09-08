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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  CheckCircle,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Award,
  RotateCcw,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  getQuizGroupByChapter,
  getQuizGroupByModule,
  submitQuiz,
} from "@/services/quiz.service";
import { progressService } from "@/services/progress.service";
import { QUESTION_TYPES, SESSION_STATUS } from "@/constants/status";
import { QuizComponent } from "@/components/ui/quiz-component";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  type: keyof typeof QUESTION_TYPES;
  correctAnswer: number | number[] | undefined;
  explanation: string;
  userAnswer?: number | number[] | string;
}

interface QuizResult {
  score: number;
  totalQuestions: number;
  passed: boolean;
  timeSpent: number;
  aiVerificationReport?: {
    total_questions: number;
    correct_answers: number;
    score_percentage: number;
    time_taken_seconds?: number;
    questions_results: Array<{
      question_index: number;
      question: string;
      question_type: string;
      user_answer: string;
      is_correct: boolean;
      correct_answer: string;
      explanation: string | null;
      feedback: string;
      score: number;
    }>;
    overall_feedback: string;
    knowledge_available: boolean;
    module_title: string;
    module_description: string;
  };
}

function isNumberArray(val: unknown): val is number[] {
  return Array.isArray(val) && val.every((v) => typeof v === "number");
}

export default function ChapterQuizPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const [quizMeta, setQuizMeta] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(
    null
  );

  useEffect(() => {
    const chapterId = params.chapterId as string;
    const moduleId = params.id as string;
    if (!chapterId || !moduleId) return;

    setLoading(true);

    // Check if this is a module quiz (chapterId is "chapter")
    const isModuleQuiz = chapterId === "chapter";

    if (isModuleQuiz) {
      // Call module quiz API
      console.log("Fetching module quiz for moduleId:", moduleId);
      getQuizGroupByModule(moduleId)
        .then((response) => {
          console.log("Module quiz response:", response);
          if (response.success) {
            setQuizMeta(response.data[0]);
            // Start quiz progress tracking
            progressService
              .startQuiz(response.data[0]._id)
              .then((res) => {
                if (res.success) {
                  console.log("Module quiz progress started successfully");
                } else {
                  console.error(
                    "Failed to start module quiz progress:",
                    res.error
                  );
                }
              })
              .catch((err) => {
                console.error("Error starting module quiz progress:", err);
              });
          } else {
            console.error("Failed to fetch module quiz:", response.error);
          }
        })
        .catch((error) => {
          console.error("Error fetching module quiz:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      // Call chapter quiz API
      console.log("Fetching chapter quiz for chapterId:", chapterId);
      getQuizGroupByChapter(chapterId)
        .then((response) => {
          console.log("Chapter quiz response:", response);
          if (response.success) {
            setQuizMeta(response.data[0]);
            // Start quiz progress tracking
            progressService
              .startQuiz(response.data[0]._id)
              .then((res) => {
                if (res.success) {
                  console.log("Chapter quiz progress started successfully");
                } else {
                  console.error(
                    "Failed to start chapter quiz progress:",
                    res.error
                  );
                }
              })
              .catch((err) => {
                console.error("Error starting chapter quiz progress:", err);
              });
          } else {
            console.error("Failed to fetch chapter quiz:", response.error);
          }
        })
        .catch((error) => {
          console.error("Error fetching chapter quiz:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [params.chapterId, params.id]);

  // Handle navigation away from quiz
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handlePopState = (e: PopStateEvent) => {
      e.preventDefault();
      setShowExitDialog(true);
      setPendingNavigation(null);
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest("a");
      if (link && !link.href.includes(window.location.pathname)) {
        e.preventDefault();
        setShowExitDialog(true);
        setPendingNavigation(link.href);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleClick);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleClick);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-b-2 border-gray-900 rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">{t("module_pages.quiz.loading")}</p>
        </div>
      </div>
    );
  }

  if (!quizMeta) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">
            {t("module_pages.quiz.error_loading")}
          </h2>
          <p className="text-gray-600 mb-4">
            {t("module_pages.quiz.error_description")}
          </p>
          <Button asChild>
            <Link href={`/${params.locale}/modules/${params.id}`}>
              {t("module_pages.quiz.back_to_module")}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        <QuizComponent
          quizGroup={quizMeta}
          onComplete={(result) => {
            // Handle quiz completion
            console.log("Quiz completed:", result);
          }}
          isPopup={false}
          title={quizMeta?.subject || t("module_pages.quiz.chapter_quiz")}
          description={quizMeta?.description || ""}
          moduleId={params.id as string}
          chapterId={params.chapterId as string}
        />
      </div>

      {/* Exit Confirmation Dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("module_pages.quiz.leave_quiz")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("module_pages.quiz.leave_quiz_description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setShowExitDialog(false);
                setPendingNavigation(null);
              }}
            >
              {t("module_pages.quiz.continue_quiz")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowExitDialog(false);
                if (pendingNavigation) {
                  // Navigate to the stored URL using router.push for better handling
                  router.push(pendingNavigation);
                } else {
                  // Fallback to browser back
                  window.history.back();
                }
                setPendingNavigation(null);
              }}
            >
              {t("module_pages.quiz.leave_quiz_confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
