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
} from "lucide-react";
import { QUESTION_TYPES } from "@/constants/status";
import { submitAnchor, submitQuiz } from "@/services/quiz.service";
import { progressService } from "@/services/progress.service";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";

interface QuizQuestion {
  _id: string;
  question: string;
  type: string;
  options: string[];
  answer: any[];
  sequence: number;
}

interface QuizGroup {
  _id: string;
  subject: string;
  difficulty: string;
  category: string;
  quizzes?: QuizQuestion[];
  quiz?: QuizQuestion[];
}

interface QuizResult {
  score: number;
  totalQuestions: number;
  passed: boolean;
  timeSpent: number;
  aiVerificationReport?: {
    score_percentage?: number;
    correct_answers?: number;
    total_questions?: number;
    overall_feedback?: string;
    tag_performance?: Array<{
      _id: string;
      tag: string;
      correct_count: number;
      total_count: number;
      performance_percentage: number;
    }>;
    questions_results?: any[];
  };
}

interface QuizComponentProps {
  quizGroup: QuizGroup;
  onComplete?: (result: QuizResult) => void;
  onClose?: () => void;
  isPopup?: boolean;
  title?: string;
  description?: string;
  anchorId?: string;
  moduleId?: string;
  chapterId?: string;
}

export function QuizComponent({
  quizGroup,
  onComplete,
  onClose,
  isPopup = false,
  title,
  description,
  anchorId,
  moduleId,
  chapterId,
}: QuizComponentProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language;
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<{
    [key: number]: number | number[] | string;
  }>({});
  const [showResults, setShowResults] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const questions = quizGroup.quizzes || quizGroup.quiz || [];

  // Debug logging
  useEffect(() => {
    console.log("QuizComponent received quizGroup:", quizGroup);
    console.log("Questions:", questions);
  }, [quizGroup, questions]);

  // Initialize quiz state when component mounts
  useEffect(() => {
    setIsInitializing(true);
    // Reset quiz state when quizGroup changes
    setCurrentQuestion(0);
    setUserAnswers({});
    setShowResults(false);
    setQuizResult(null);
    setTimeSpent(0);
    setStartTime(Date.now());

    // Start quiz progress tracking
    if (isPopup && anchorId) {
      progressService.startAnchor(anchorId).then((res) => {
        if (res.success) {
          console.log("Anchor progress started successfully");
        } else {
          console.error("Failed to start anchor progress:", res.error);
        }
      });
    } else {
      console.log("Starting quiz progress", quizGroup);

      progressService
        .startQuiz(quizGroup._id)
        .then((res) => {
          if (res.success) {
            console.log("Quiz progress started successfully");
          } else {
            console.error("Failed to start quiz progress:", res.error);
          }
        })
        .catch((err) => {
          console.error("Error starting quiz progress:", err);
        });
    }
    // Small delay to ensure smooth initialization
    const timer = setTimeout(() => {
      setIsInitializing(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [quizGroup._id]); // Reset when quiz group changes

  // Start timer when quiz starts
  useEffect(() => {
    if (!startTime) {
      setStartTime(Date.now());
    }
  }, [startTime]);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (startTime && !showResults) {
      interval = setInterval(() => {
        setTimeSpent(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [startTime, showResults]);

  const handleAnswerSelect = (questionIndex: number, answerIndex: number) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionIndex]: answerIndex,
    }));
  };

  const handleMultiSelect = (
    questionIndex: number,
    optionIndex: number,
    checked: boolean
  ) => {
    setUserAnswers((prev) => {
      const prevArr = Array.isArray(prev[questionIndex])
        ? prev[questionIndex]
        : [];
      let newArr: number[];
      if (checked) {
        newArr = [...prevArr, optionIndex];
      } else {
        newArr = prevArr.filter((i: number) => i !== optionIndex);
      }
      return { ...prev, [questionIndex]: newArr };
    });
  };

  const handleScenarioAnswer = (questionIndex: number, value: string) => {
    setUserAnswers((prev) => ({ ...prev, [questionIndex]: value }));
  };

  const handleNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmitQuiz = async () => {
    setSubmittingQuiz(true);

    // Prepare answers for API submission
    const answers = questions.map((question, index) => {
      const userAnswer = userAnswers[index];
      let selectedAnswers: string[] = [];

      if (
        question.type === QUESTION_TYPES.SINGLE_SELECT &&
        typeof userAnswer === "number"
      ) {
        selectedAnswers = [question.options[userAnswer]];
      } else if (
        question.type === QUESTION_TYPES.MULTI_SELECT &&
        Array.isArray(userAnswer)
      ) {
        selectedAnswers = userAnswer.map(
          (answerIndex) => question.options[answerIndex]
        );
      } else if (
        question.type === QUESTION_TYPES.SCENARIO_BASED &&
        typeof userAnswer === "string"
      ) {
        selectedAnswers = [userAnswer];
      }

      return {
        quiz_id: question._id,
        selected_answers: selectedAnswers,
      };
    });

    // Calculate time taken in seconds
    const totalTimeTakenSeconds = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : 0;

    try {
      // Submit quiz to API
      let submitResponse;
      if (isPopup && anchorId) {
        submitResponse = await submitAnchor(
          anchorId,
          quizGroup._id,
          answers,
          totalTimeTakenSeconds
        );
      } else {
        submitResponse = await submitQuiz(
          quizGroup._id,
          answers,
          totalTimeTakenSeconds
        );
      }

      if (submitResponse && submitResponse.success) {
        console.log("Quiz submitted successfully");
        console.log("Full submit response:", submitResponse);
        const apiData = submitResponse.data;
        const quizData = apiData.data;
        console.log("Quiz data:", quizData);
        console.log("AI verification report:", quizData.ai_verification_report);

        const result: QuizResult = {
          score: quizData.score_percentage || 0,
          totalQuestions: quizData.total_questions || questions.length,
          passed: quizData.is_passed || false,
          timeSpent: quizData.time_taken_seconds || timeSpent || 0,
          aiVerificationReport: quizData.ai_verification_report
            ? {
                score_percentage:
                  quizData.ai_verification_report.score_percentage,
                correct_answers:
                  quizData.ai_verification_report.correct_answers,
                total_questions:
                  quizData.ai_verification_report.total_questions,
                overall_feedback:
                  quizData.ai_verification_report.overall_feedback,
                tag_performance: quizData.tag_performance,
                questions_results:
                  quizData.ai_verification_report.questions_results,
              }
            : undefined,
        };
        console.log("Final result object:", result);
        setQuizResult(result);
        setShowResults(true);
        onComplete?.(result);
      } else {
        console.error("Failed to submit quiz:", submitResponse.error);
        // Fallback to local calculation
        const correctAnswers = questions.reduce((count, question, index) => {
          const userAnswer = userAnswers[index];
          // For now, assume all answers are correct in fallback
          return count + 1;
        }, 0);

        const score = Math.round((correctAnswers / questions.length) * 100);
        const result: QuizResult = {
          score,
          totalQuestions: questions.length,
          passed: score >= 70,
          timeSpent:
            timeSpent ||
            (startTime ? Math.floor((Date.now() - startTime) / 1000) : 0),
        };
        setQuizResult(result);
        setShowResults(true);
        onComplete?.(result);
      }
    } catch (error) {
      console.error("Error submitting quiz:", error);
      // Fallback to local calculation
      const correctAnswers = questions.reduce((count, question, index) => {
        const userAnswer = userAnswers[index];
        // For now, assume all answers are correct in fallback
        return count + 1;
      }, 0);

      const score = Math.round((correctAnswers / questions.length) * 100);
      const result: QuizResult = {
        score,
        totalQuestions: questions.length,
        passed: score >= 70,
        timeSpent:
          timeSpent ||
          (startTime ? Math.floor((Date.now() - startTime) / 1000) : 0),
      };
      setQuizResult(result);
      setShowResults(true);
      onComplete?.(result);
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleRetakeQuiz = () => {
    setCurrentQuestion(0);
    setUserAnswers({});
    setShowResults(false);
    setQuizResult(null);
    setStartTime(Date.now());
    setTimeSpent(0);

    // Start quiz progress tracking for retake
    progressService
      .startQuiz(quizGroup._id)
      .then((res) => {
        if (res.success) {
          console.log("Quiz retake progress started successfully");
        } else {
          console.error("Failed to start quiz retake progress:", res.error);
        }
      })
      .catch((err) => {
        console.error("Error starting quiz retake progress:", err);
      });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const currentQ = questions[currentQuestion];
  const answeredQuestions = Object.keys(userAnswers).length;
  const progressPercentage =
    questions.length > 0 ? (answeredQuestions / questions.length) * 100 : 0;

  // Show loading state while initializing
  if (isInitializing) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="animate-spin w-6 h-6 border-b-2 border-gray-900 rounded-full" />
              {t("module_pages.quiz.loading")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              {t("module_pages.quiz.preparing_quiz")}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If no questions are available, show a message
  if (questions.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="w-6 h-6 text-red-600" />
              {t("module_pages.quiz.no_quiz_found")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              {t("module_pages.quiz.no_quiz_questions", {
                type: isPopup ? "popup" : "page",
              })}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentQ) return null;

  if (showResults && quizResult) {
    return (
      <div className="space-y-6">
        {/* Results Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {quizResult.passed ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <XCircle className="w-6 h-6 text-red-600" />
              )}
              {t("module_pages.quiz.quiz_results")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center mb-8">
              <div
                className={`text-6xl font-bold mb-4 ${
                  quizResult.passed ? "text-green-600" : "text-red-600"
                }`}
              >
                {quizResult.aiVerificationReport
                  ? quizResult.aiVerificationReport.score_percentage
                  : quizResult.score}
                %
              </div>
              <div className="flex items-center justify-center mb-4">
                {quizResult.passed ? (
                  <Badge className="bg-green-100 text-green-800 text-lg px-4 py-2">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    {t("module_pages.quiz.passed")}
                  </Badge>
                ) : (
                  <Badge className="bg-red-100 text-red-800 text-lg px-4 py-2">
                    <XCircle className="w-5 h-5 mr-2" />
                    {t("module_pages.quiz.failed")}
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
                <div className="text-center">
                  <div className="text-lg sm:text-2xl font-bold text-blue-600">
                    {quizResult.aiVerificationReport
                      ? quizResult.aiVerificationReport.correct_answers
                      : answeredQuestions}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">
                    {t("module_pages.quiz.correct")}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-lg sm:text-2xl font-bold text-gray-600">
                    {quizResult.aiVerificationReport
                      ? quizResult.aiVerificationReport.total_questions
                      : quizResult.totalQuestions}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">
                    {t("module_pages.quiz.total")}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-lg sm:text-2xl font-bold text-purple-600">
                    {formatTime(quizResult.timeSpent)}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">
                    {t("module_pages.quiz.time")}
                  </div>
                </div>
              </div>
            </div>

            {quizResult.aiVerificationReport?.overall_feedback && (
              <Alert className="mb-6">
                <Award className="h-4 w-4" />
                <AlertDescription>
                  {quizResult.aiVerificationReport.overall_feedback}
                </AlertDescription>
              </Alert>
            )}

            {/* Tag Performance Section */}
            {quizResult.aiVerificationReport?.tag_performance &&
              quizResult.aiVerificationReport.tag_performance.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4 text-gray-800">
                    {t("module_pages.quiz.tag_performance") ||
                      "Tag Performance"}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {quizResult.aiVerificationReport.tag_performance.map(
                      (tag: any, index: number) => (
                        <div
                          key={tag._id || index}
                          className="bg-gray-50 rounded-lg p-4 border"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-800">
                              {tag.tag}
                            </span>
                            <Badge
                              variant={
                                tag.performance_percentage >= 80
                                  ? "default"
                                  : tag.performance_percentage >= 60
                                  ? "secondary"
                                  : "destructive"
                              }
                              className="text-xs"
                            >
                              {tag.performance_percentage}%
                            </Badge>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm text-gray-600">
                              <span>
                                {t("module_pages.quiz.correct") || "Correct"}:{" "}
                                {tag.correct_count}
                              </span>
                              <span>
                                {t("module_pages.quiz.total") || "Total"}:{" "}
                                {tag.total_count}
                              </span>
                            </div>
                            <Progress
                              value={tag.performance_percentage}
                              className={`h-2 ${
                                tag.performance_percentage >= 80
                                  ? "bg-green-100 [&>div]:bg-green-600"
                                  : tag.performance_percentage >= 60
                                  ? "bg-yellow-100 [&>div]:bg-yellow-600"
                                  : "bg-red-100 [&>div]:bg-red-600"
                              }`}
                            />
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          {!quizResult.passed && (
            <Button onClick={handleRetakeQuiz} variant="outline">
              <RotateCcw className="w-4 h-4 mr-2" />
              {t("module_pages.quiz.retake_quiz")}
            </Button>
          )}
          {quizResult.passed && (
            <>
              {/* Chapter completion quiz - direct redirect to chapter details */}
              {!isPopup && moduleId && chapterId && (
                <Button
                  onClick={() => {
                    router.push(
                      `/${locale}/modules/${moduleId}/chapters/${chapterId}`
                    );
                  }}
                  className="mr-2"
                >
                  {t("module_pages.quiz.go_to_chapter_details")}
                </Button>
              )}

              <Button
                onClick={() => {
                  if (isPopup && onClose) {
                    onClose();
                  } else {
                    // Redirect to modules list with locale
                    router.push(`/${locale}/modules`);
                  }
                }}
              >
                {t("module_pages.continue")}
              </Button>
            </>
          )}
        </div>

        {/* Question Review - Show in both popup and full page mode */}
        <Card>
          <CardHeader>
            <CardTitle>{t("module_pages.quiz.question_review")}</CardTitle>
            <CardDescription>
              {t("module_pages.quiz.review_answers_feedback")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {quizResult.aiVerificationReport?.questions_results
                ? // Use AI verification report data
                  quizResult.aiVerificationReport.questions_results.map(
                    (result: any) => {
                      // Find the corresponding question to get options
                      const questionIndex = result.question_index - 1; // Convert to 0-based index
                      const question = questions[questionIndex];

                      return (
                        <div
                          key={result.question_index}
                          className="border-b pb-6 last:border-b-0"
                        >
                          <div className="flex items-start space-x-4">
                            <div className="flex-shrink-0">
                              {result.is_correct ? (
                                <CheckCircle className="w-6 h-6 text-green-600" />
                              ) : (
                                <XCircle className="w-6 h-6 text-red-600" />
                              )}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold mb-2">
                                Question {result.question_index}:{" "}
                                {result.question}
                              </h3>
                              <div className="space-y-2 mb-4">
                                {/* Show options for SINGLE_SELECT and MULTI_SELECT questions */}
                                {(result.question_type === "SINGLE_SELECT" ||
                                  result.question_type === "MULTI_SELECT") &&
                                  question && (
                                    <div className="space-y-2 mb-3">
                                      <p className="text-sm font-medium text-gray-700">
                                        {t("module_pages.quiz.options")}:
                                      </p>
                                      {question.options.map(
                                        (
                                          option: string,
                                          optionIndex: number
                                        ) => (
                                          <div
                                            key={optionIndex}
                                            className={`p-2 rounded text-sm ${
                                              option === result.user_answer
                                                ? result.is_correct
                                                  ? "bg-green-100 border border-green-300"
                                                  : "bg-red-100 border border-red-300"
                                                : "bg-gray-50"
                                            }`}
                                          >
                                            <span className="font-medium mr-2">
                                              {String.fromCharCode(
                                                65 + optionIndex
                                              )}
                                              .
                                            </span>
                                            {option}
                                            {option === result.user_answer && (
                                              <Badge
                                                className={`ml-2 text-white text-xs ${
                                                  result.is_correct
                                                    ? "bg-green-600"
                                                    : "bg-red-600"
                                                }`}
                                              >
                                                {result.is_correct
                                                  ? t(
                                                      "module_pages.quiz.correct"
                                                    )
                                                  : t(
                                                      "module_pages.quiz.failed"
                                                    )}
                                              </Badge>
                                            )}
                                          </div>
                                        )
                                      )}
                                    </div>
                                  )}

                                <div className="p-3 rounded bg-gray-50">
                                  <p className="text-sm text-gray-800">
                                    <strong>
                                      {t("module_pages.quiz.your_answer")}:
                                    </strong>{" "}
                                    {result.user_answer ||
                                      t("module_pages.quiz.no_answer_provided")}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }
                  )
                : // Fallback to original display if no AI report
                  questions.map((question, index) => (
                    <div
                      key={question._id}
                      className="border-b pb-6 last:border-b-0"
                    >
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          {/* For now, show all as correct since we don't have correct answers */}
                          <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold mb-2">
                            Question {index + 1}: {question.question}
                          </h3>
                          <div className="space-y-2 mb-4">
                            <div className="p-3 rounded bg-gray-50">
                              <p className="text-sm text-gray-800">
                                <strong>
                                  {t("module_pages.quiz.your_answer")}:
                                </strong>{" "}
                                {typeof userAnswers[index] === "string"
                                  ? userAnswers[index]
                                  : t("module_pages.quiz.not_answered")}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quiz Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="w-full sm:w-auto">
              <CardTitle className="text-xl sm:text-2xl">
                {title || quizGroup.subject}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {description || ""}
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeSpent)}</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 mb-2">
            <span className="text-sm font-medium">
              {t("module_pages.quiz.question_of", {
                current: currentQuestion + 1,
                total: questions.length,
              })}
            </span>
            <span className="text-sm text-gray-600">
              {Math.round(progressPercentage)}%{" "}
              {t("module_pages.quiz.complete")}
            </span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </CardContent>
      </Card>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">
            {t("module_pages.quiz.question")} {currentQuestion + 1}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <p className="text-lg">{currentQ.question}</p>
            {currentQ.type === QUESTION_TYPES.SINGLE_SELECT && (
              <RadioGroup
                value={
                  typeof userAnswers[currentQuestion] === "number" &&
                  !isNaN(userAnswers[currentQuestion])
                    ? userAnswers[currentQuestion].toString()
                    : ""
                }
                onValueChange={(value) =>
                  handleAnswerSelect(currentQuestion, Number(value))
                }
              >
                {currentQ.options.map((option, index) => (
                  <div
                    key={index}
                    className="flex items-center space-x-2 px-3 rounded-lg border hover:bg-gray-50"
                  >
                    <RadioGroupItem
                      value={index.toString()}
                      id={`option-${currentQuestion}-${index}`}
                    />
                    <Label
                      htmlFor={`option-${currentQuestion}-${index}`}
                      className="flex-1 py-3 cursor-pointer"
                    >
                      <span className="font-medium mr-2">
                        {String.fromCharCode(65 + index)}.
                      </span>
                      {option}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}
            {currentQ.type === QUESTION_TYPES.MULTI_SELECT && (
              <div className="space-y-2">
                {currentQ.options.map((option, index) => (
                  <div
                    key={index}
                    className="flex items-center space-x-2 px-3 rounded-lg border hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={
                        Array.isArray(userAnswers[currentQuestion]) &&
                        userAnswers[currentQuestion].includes(index)
                      }
                      onChange={(e) =>
                        handleMultiSelect(
                          currentQuestion,
                          index,
                          e.target.checked
                        )
                      }
                      className="w-4 h-4 border border-gray-300 rounded"
                      id={`multi-${currentQuestion}-${index}`}
                    />
                    <Label
                      htmlFor={`multi-${currentQuestion}-${index}`}
                      className="flex-1 py-3 cursor-pointer"
                    >
                      <span className="font-medium mr-2">
                        {String.fromCharCode(65 + index)}.
                      </span>
                      {option}
                    </Label>
                  </div>
                ))}
              </div>
            )}
            {currentQ.type === QUESTION_TYPES.SCENARIO_BASED && (
              <textarea
                className="w-full border rounded p-2"
                placeholder={t("module_pages.quiz.type_answer_here")}
                value={
                  typeof userAnswers[currentQuestion] === "string"
                    ? userAnswers[currentQuestion]
                    : ""
                }
                onChange={(e) =>
                  handleScenarioAnswer(currentQuestion, e.target.value)
                }
                rows={4}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <Button
              variant="outline"
              onClick={handlePreviousQuestion}
              disabled={currentQuestion === 0}
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("module_pages.quiz.previous")}
            </Button>

            <div className="flex items-center justify-center sm:justify-start w-full sm:w-auto">
              <span className="text-sm text-gray-600">
                {t("module_pages.quiz.answered_of", {
                  answered: answeredQuestions,
                  total: questions.length,
                })}
              </span>
            </div>

            {currentQuestion === questions.length - 1 ? (
              <Button
                onClick={handleSubmitQuiz}
                disabled={
                  submittingQuiz ||
                  Object.keys(userAnswers).length !== questions.length ||
                  questions.some((question, index) => {
                    const userAnswer = userAnswers[index];
                    if (userAnswer === undefined) return true;
                    if (
                      question.type === "MULTI_SELECT" &&
                      Array.isArray(userAnswer) &&
                      userAnswer.length === 0
                    )
                      return true;
                    if (
                      question.type === "SCENARIO_BASED" &&
                      typeof userAnswer === "string" &&
                      userAnswer.trim() === ""
                    )
                      return true;
                    return false;
                  })
                }
                className="w-full sm:w-auto"
              >
                {submittingQuiz ? (
                  <>
                    <span className="animate-spin mr-2 w-4 h-4 border-b-2 border-t-transparent border-white rounded-full inline-block" />
                    {t("module_pages.quiz.submitting")}
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4 mr-2" />
                    {t("module_pages.quiz.submit_quiz")}
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleNextQuestion}
                disabled={
                  userAnswers[currentQuestion] === undefined ||
                  (Array.isArray(userAnswers[currentQuestion]) &&
                    userAnswers[currentQuestion].length === 0) ||
                  (typeof userAnswers[currentQuestion] === "string" &&
                    userAnswers[currentQuestion].trim() === "")
                }
                className="w-full sm:w-auto"
              >
                {t("module_pages.quiz.next")}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
