"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Star, Target, Loader2, Play, Calendar } from "lucide-react";
import {
  learningLogService,
  LearningLog,
} from "@/services/learning-log.service";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { RichTextDisplay } from "@/components/ui/rich-text-display";

export default function LearningLogDetailPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const [learningLog, setLearningLog] = useState<LearningLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      fetchLearningLogDetail(params.id as string);
    }
  }, [params.id]);

  const fetchLearningLogDetail = async (logId: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await learningLogService.getLearningLogById(logId);

      if (response.success && response.data) {
        setLearningLog(response.data);
      } else {
        setError(response.error || "Failed to fetch learning log details");
      }
    } catch (err) {
      setError("An error occurred while fetching learning log details");
      console.error("Error fetching learning log details:", err);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600";
    if (score >= 6) return "text-yellow-600";
    return "text-red-600";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">{t("learning_log_details.loading")}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("learning_log_details.error_title")}
          </h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="flex gap-2 justify-center">
            <Button onClick={() => fetchLearningLogDetail(params.id as string)}>
              {t("learning_log_details.try_again")}
            </Button>
            <Button variant="outline" onClick={() => router.back()}>
              {t("learning_log_details.go_back")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!learningLog) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("learning_log_details.not_found_title")}
          </h3>
          <p className="text-gray-600 mb-4">
            {t("learning_log_details.not_found_message")}
          </p>
          <Button variant="outline" onClick={() => router.back()}>
            {t("learning_log_details.go_back")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="px-2 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-4 sm:mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/${params.locale}/learning-log`)}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {t("learning_log_details.back")}
                </span>
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <Star className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                  <span className="hidden sm:inline">
                    {t("learning_log_details.page_title")}
                  </span>
                  <span className="sm:hidden">
                    {t("learning_log_details.page_title_mobile")}
                  </span>
                </h1>
                <p className="text-gray-600 text-sm sm:text-base">
                  {learningLog.module.title}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">
                  {new Date(learningLog.created_at).toLocaleDateString(
                    undefined,
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <Button
                variant="outline"
                className="flex items-center gap-2 flex-1 sm:flex-none"
                asChild
              >
                <Link
                  href={`/${params.locale}/modules/${learningLog.module._id}/ai-practice/${learningLog.session._id}`}
                >
                  <Play className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {t("learning_log_details.view_ai_session")}
                  </span>
                  <span className="sm:hidden">
                    {t("learning_log_details.view_ai_session_mobile")}
                  </span>
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Performance Ratings */}
        <Card className="mb-4 sm:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-blue-600" />
              {t("learning_log_details.ratings")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-6">
              <div className="text-center p-2 sm:p-4 bg-blue-50 rounded-lg">
                <div
                  className={`text-xl sm:text-2xl lg:text-3xl font-bold ${getScoreColor(
                    learningLog.rating.overall_score
                  )} mb-1 sm:mb-2`}
                >
                  {learningLog.rating.overall_score}/10
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-700">
                  {t("learning_log_details.overall_score")}
                </div>
              </div>

              <div className="text-center p-2 sm:p-4 bg-green-50 rounded-lg">
                <div
                  className={`text-xl sm:text-2xl lg:text-3xl font-bold ${getScoreColor(
                    learningLog.rating.communication_score
                  )} mb-1 sm:mb-2`}
                >
                  {learningLog.rating.communication_score}/10
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-700">
                  {t("learning_log_details.communication")}
                </div>
              </div>

              <div className="text-center p-2 sm:p-4 bg-purple-50 rounded-lg">
                <div
                  className={`text-xl sm:text-2xl lg:text-3xl font-bold ${getScoreColor(
                    learningLog.rating.professionalism_score
                  )} mb-1 sm:mb-2`}
                >
                  {learningLog.rating.professionalism_score}/10
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-700">
                  {t("learning_log_details.professionalism")}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* User Reviews */}
        {(learningLog.user_review?.length || 0) > 0 && (
          <Card className="mb-4 sm:mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-indigo-600" />
                {t("learning_log_details.reviews")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {learningLog.user_review.map((review, index) => (
                  <div
                    key={review._id}
                    className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
                  >
                    {/* Header with rating and date */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-100/50 border border-blue-200/50">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= review.rating
                                  ? "text-yellow-500 fill-current"
                                  : "text-gray-400"
                              }`}
                            />
                          ))}
                          <span className="ml-2 font-semibold text-sm text-blue-800 bg-blue-200/50 px-2 py-1 rounded border border-blue-300/50">
                            {review.rating}/5
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-blue-700 px-3 py-2 rounded-lg bg-blue-100/50 border border-blue-200/50">
                        <Calendar className="h-3 w-3" />
                        {new Date(review.created_at).toLocaleDateString(
                          undefined,
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                        {review.reviewer_role && (
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className="text-xs px-3 py-1 bg-blue-200 text-blue-900 border border-blue-300"
                            >
                              {review.reviewer_role === "SCHOOL_ADMIN"
                                ? t("learning_log_details.school_admin")
                                : t("learning_log_details.professor")}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Role and Feedback */}
                    <div className="space-y-3">
                      {review.feedback && (
                        <div className="bg-blue-100/30 rounded-lg p-3 border border-blue-200/50">
                          <div className="flex items-start gap-2">
                            <p className="text-sm text-blue-900 leading-relaxed">
                              <RichTextDisplay
                                content={review.feedback}
                                className="text-sm text-blue-900 leading-relaxed"
                              />
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-orange-600" />
              {t("learning_log_details.analysis")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4 lg:space-y-6">
              {/* All Skill Gaps with Frequency */}
              <div className="space-y-1.5 sm:space-y-2 lg:space-y-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-gray-100 rounded-full">
                    <Target className="h-3.5 w-3.5 text-gray-600" />
                  </div>
                  <h4 className="font-semibold text-gray-800 text-sm">
                    {t("learning_log_details.all_skill_gaps")}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 sm:gap-1.5 lg:gap-2">
                  {learningLog.skill_gaps.map((gap, index) => {
                    const frequencyData =
                      learningLog.all_skill_gap_counts?.find(
                        (sg) => sg._id === gap
                      );
                    const frequency = frequencyData?.count || 1;
                    const isPrimary = index === 0;

                    return (
                      <div
                        key={index}
                        className={`group relative p-1 sm:p-2 lg:p-3 rounded-lg border transition-all duration-200 ${
                          isPrimary
                            ? "bg-blue-50 border-blue-200 shadow-sm"
                            : "bg-gray-50 border-gray-200 hover:border-gray-300 hover:shadow-sm"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <div className="flex-shrink-0">
                            <div
                              className={`w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 rounded-full flex items-center justify-center ${
                                isPrimary ? "bg-blue-200" : "bg-gray-200"
                              }`}
                            >
                              <span
                                className={`font-semibold text-xs ${
                                  isPrimary ? "text-blue-700" : "text-gray-600"
                                }`}
                              >
                                {index + 1}
                              </span>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`font-medium text-xs leading-tight transition-colors ${
                                isPrimary
                                  ? "text-blue-900"
                                  : "text-gray-700 group-hover:text-gray-900"
                              }`}
                            >
                              {gap}
                            </p>
                          </div>
                          <div className="flex-shrink-0 flex items-center gap-1">
                            {isPrimary && (
                              <Badge className="bg-blue-200 text-blue-800 text-xs px-1 py-0.5 border border-blue-300">
                                {t("learning_log_details.primary")}
                              </Badge>
                            )}
                            <Badge
                              className={`text-xs px-1 py-0.5 ${
                                isPrimary
                                  ? "bg-blue-200 text-blue-800"
                                  : "bg-gray-200 text-gray-700"
                              }`}
                            >
                              {frequency}x
                            </Badge>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Strengths */}
              {learningLog.strengths.length > 0 && (
                <div className="mt-3 sm:mt-4 lg:mt-6">
                  <h4 className="font-semibold text-green-800 mb-1.5 sm:mb-2 lg:mb-3 text-sm sm:text-base">
                    🎯 {t("learning_log_details.strengths")}
                  </h4>
                  <ul className="space-y-0.5 sm:space-y-1 lg:space-y-2 list-disc list-inside">
                    {learningLog.strengths.map((strength, index) => (
                      <li
                        key={index}
                        className="text-xs sm:text-sm text-gray-700"
                      >
                        {strength}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Areas for Improvement */}
              {learningLog.areas_for_improvement.length > 0 && (
                <div className="mt-3 sm:mt-4 lg:mt-6">
                  <h4 className="font-semibold text-orange-800 mb-1.5 sm:mb-2 lg:mb-3 text-sm sm:text-base">
                    📈 {t("learning_log_details.areas_for_improvement")}
                  </h4>
                  <ul className="space-y-0.5 sm:space-y-1 lg:space-y-2 list-disc list-inside">
                    {learningLog.areas_for_improvement.map((area, index) => (
                      <li
                        key={index}
                        className="text-xs sm:text-sm text-gray-700"
                      >
                        {area}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Missed Opportunities */}
              {learningLog.missed_opportunities.length > 0 && (
                <div className="mt-3 sm:mt-4 lg:mt-6">
                  <h4 className="font-semibold text-red-800 mb-1.5 sm:mb-2 lg:mb-3 text-sm sm:text-base">
                    ⚠️ {t("learning_log_details.missed_opportunities")}
                  </h4>
                  <ul className="space-y-0.5 sm:space-y-1 lg:space-y-2 list-disc list-inside">
                    {learningLog.missed_opportunities.map(
                      (opportunity, index) => (
                        <li
                          key={index}
                          className="text-xs sm:text-sm text-gray-700"
                        >
                          {opportunity}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {/* Suggestions */}
              {(learningLog.suggestions?.length || 0) > 0 && (
                <div className="mt-3 sm:mt-4 lg:mt-6">
                  <h4 className="font-semibold text-blue-800 mb-1.5 sm:mb-2 lg:mb-3 text-sm sm:text-base">
                    💡 {t("learning_log_details.suggestions")}
                  </h4>
                  <ul className="space-y-0.5 sm:space-y-1 lg:space-y-2 list-disc list-inside">
                    {(learningLog.suggestions || []).map(
                      (suggestion, index) => (
                        <li
                          key={index}
                          className="text-xs sm:text-sm text-gray-700"
                        >
                          {suggestion}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {/* Keywords for Learning */}
              {(learningLog.keywords_for_learning?.length || 0) > 0 && (
                <div className="mt-3 sm:mt-4 lg:mt-6">
                  <h4 className="font-semibold text-purple-800 mb-1.5 sm:mb-2 lg:mb-3 text-sm sm:text-base">
                    🏷️ {t("learning_log_details.keywords_for_learning")}
                  </h4>
                  <div className="flex flex-wrap gap-1 sm:gap-2">
                    {(learningLog.keywords_for_learning || []).map(
                      (keyword) => (
                        <Badge
                          key={keyword}
                          variant="outline"
                          className="text-xs bg-purple-100 text-purple-800"
                        >
                          #{keyword}
                        </Badge>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
