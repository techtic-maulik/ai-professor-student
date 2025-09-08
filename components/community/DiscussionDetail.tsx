"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useTranslation } from "react-i18next";
import {
  Heart,
  MessageCircle,
  Pin,
  Reply,
  MoreHorizontal,
  Flag,
  ArrowLeft,
  Send,
  ThumbsUp,
  ThumbsDown,
  Calendar,
  Clock,
  Video,
  FileText,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  Eye,
} from "lucide-react";
import {
  communityService,
  Discussion,
  Reply as ReplyType,
  CreateReplyRequest,
  ReportRequest,
} from "@/services/community.service";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { EditDiscussion } from "./EditDiscussion";
import { EditReply } from "./EditReply";
import { DeleteConfirmation } from "./DeleteConfirmation";
import { MentionInput } from "./MentionInput";
import { MentionRenderer } from "./MentionRenderer";
import { useAuth } from "@/contexts/auth-context";
import { getAvatarUrl } from "@/lib/avatar-utils";

interface DiscussionDetailProps {
  discussionId: string;
  onBack: () => void;
}

interface CreateReplyFormData {
  content: string;
  mentions: string[];
  parent_reply_id?: string;
}

export function DiscussionDetail({
  discussionId,
  onBack,
}: DiscussionDetailProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [discussion, setDiscussion] = useState<Discussion | null>(null);
  const [replies, setReplies] = useState<ReplyType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingReply, setIsCreatingReply] = useState(false);
  const [replyForm, setReplyForm] = useState<CreateReplyFormData>({
    content: "",
    mentions: [],
  });
  const [showReplyDialog, setShowReplyDialog] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ReplyType | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreReplies, setHasMoreReplies] = useState(true);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(
    new Set()
  );
  const [subReplies, setSubReplies] = useState<Record<string, ReplyType[]>>({});
  const [loadingSubReplies, setLoadingSubReplies] = useState<Set<string>>(
    new Set()
  );

  // State for edit/delete functionality
  const [editingDiscussion, setEditingDiscussion] = useState<Discussion | null>(
    null
  );
  const [showEditDiscussionDialog, setShowEditDiscussionDialog] =
    useState(false);
  const [editingReply, setEditingReply] = useState<ReplyType | null>(null);
  const [showEditReplyDialog, setShowEditReplyDialog] = useState(false);
  const [deletingDiscussion, setDeletingDiscussion] =
    useState<Discussion | null>(null);
  const [deletingReply, setDeletingReply] = useState<ReplyType | null>(null);
  const [showDeleteDiscussionDialog, setShowDeleteDiscussionDialog] =
    useState(false);
  const [showDeleteReplyDialog, setShowDeleteReplyDialog] = useState(false);
  const [isDeletingDiscussion, setIsDeletingDiscussion] = useState(false);
  const [isDeletingReply, setIsDeletingReply] = useState(false);

  // Report dialog state
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportingEntity, setReportingEntity] = useState<{
    type: "DISCUSSION" | "REPLY";
    id: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  // Load discussion and replies
  useEffect(() => {
    loadDiscussion();
    loadReplies();
  }, [discussionId]);

  const loadDiscussion = async () => {
    try {
      setIsLoading(true);
      const discussionData = await communityService.getDiscussion(discussionId);
      setDiscussion(discussionData);
    } catch (error: any) {
      toast.error(error.message || "Failed to load discussion");
    } finally {
      setIsLoading(false);
    }
  };

  const loadReplies = async (page = 1) => {
    try {
      const repliesData = await communityService.getReplies(discussionId, {
        page,
        limit: 10,
        sortBy: "created_at",
        sortOrder: "asc",
      });

      if (page === 1) {
        setReplies(repliesData.replies);
      } else {
        setReplies((prev) => [...(prev || []), ...repliesData.replies]);
      }

      setHasMoreReplies(repliesData.page < repliesData.totalPages);
      setCurrentPage(page);
    } catch (error: any) {
      toast.error(error.message || "Failed to load replies");
    }
  };

  const loadSubReplies = async (replyId: string) => {
    try {
      setLoadingSubReplies((prev) => new Set(prev).add(replyId));
      const subRepliesData = await communityService.getSubReplies(replyId, {
        page: 1,
        limit: 10,
        sortBy: "created_at",
        sortOrder: "asc",
      });

      setSubReplies((prev) => ({
        ...prev,
        [replyId]: subRepliesData.replies,
      }));
    } catch (error: any) {
      toast.error(error.message || "Failed to load sub-replies");
    } finally {
      setLoadingSubReplies((prev) => {
        const newSet = new Set(prev);
        newSet.delete(replyId);
        return newSet;
      });
    }
  };

  const toggleSubReplies = async (replyId: string) => {
    const isExpanded = expandedReplies.has(replyId);

    if (isExpanded) {
      // Collapse
      setExpandedReplies((prev) => {
        const newSet = new Set(prev);
        newSet.delete(replyId);
        return newSet;
      });
    } else {
      // Expand
      setExpandedReplies((prev) => new Set(prev).add(replyId));

      // Load sub-replies if not already loaded
      if (!subReplies[replyId]) {
        await loadSubReplies(replyId);
      }
    }
  };

  const handleLikeDiscussion = async () => {
    if (!discussion) return;

    try {
      const result = await communityService.toggleLike(
        "DISCUSSION",
        discussion._id
      );
      setDiscussion((prev) =>
        prev
          ? {
              ...prev,
              has_liked: result.is_liked,
              like_count:
                result.like_count === -1
                  ? result.is_liked
                    ? (prev.like_count || 0) + 1
                    : Math.max(0, (prev.like_count || 0) - 1)
                  : result.like_count,
            }
          : null
      );
      toast.success(
        result.is_liked ? "Discussion liked!" : "Discussion unliked!"
      );
    } catch (error: any) {
      toast.error(error.message || "Failed to like discussion");
    }
  };

  const handleLikeReply = async (replyId: string) => {
    try {
      const result = await communityService.toggleLike("REPLY", replyId);

      // Update main replies
      setReplies((prev) =>
        (prev || []).map((reply) =>
          reply._id === replyId
            ? {
                ...reply,
                has_liked: result.is_liked,
                like_count:
                  result.like_count === -1
                    ? result.is_liked
                      ? (reply.like_count || 0) + 1
                      : Math.max(0, (reply.like_count || 0) - 1)
                    : result.like_count,
              }
            : reply
        )
      );

      // Update sub-replies if the liked reply is a sub-reply
      setSubReplies((prev) => {
        const updatedSubReplies = { ...prev };
        Object.keys(updatedSubReplies).forEach((parentId) => {
          updatedSubReplies[parentId] = updatedSubReplies[parentId].map(
            (subReply) =>
              subReply._id === replyId
                ? {
                    ...subReply,
                    has_liked: result.is_liked,
                    like_count:
                      result.like_count === -1
                        ? result.is_liked
                          ? (subReply.like_count || 0) + 1
                          : Math.max(0, (subReply.like_count || 0) - 1)
                        : result.like_count,
                  }
                : subReply
          );
        });
        return updatedSubReplies;
      });

      toast.success(
        result.is_liked
          ? t("community.discussion_detail.reply_liked")
          : t("community.discussion_detail.reply_unliked")
      );
    } catch (error: any) {
      toast.error(
        error.message || t("community.discussion_detail.failed_to_like_reply")
      );
    }
  };

  const handleCreateReply = async () => {
    if (!discussion || !replyForm.content.trim()) return;

    try {
      setIsCreatingReply(true);
      const replyData: CreateReplyRequest = {
        school_id: user?.school_id || "",
        discussion_id: discussion._id,
        content: replyForm.content,
        mentions: replyForm.mentions,
        parent_reply_id: replyingTo?._id,
      };

      const newReply = await communityService.createReply(replyData);

      // Check if this is a sub-reply (has parent_reply_id)
      if (newReply.parent_reply_id) {
        // Add to sub-replies of the parent
        setSubReplies((prev) => ({
          ...prev,
          [newReply.parent_reply_id!]: [
            ...(prev[newReply.parent_reply_id!] || []),
            newReply,
          ],
        }));

        // Update parent reply's sub_reply_count and has_sub_replies
        setReplies((prev) =>
          (prev || []).map((reply) =>
            reply._id === newReply.parent_reply_id
              ? {
                  ...reply,
                  sub_reply_count: (reply.sub_reply_count || 0) + 1,
                  has_sub_replies: true,
                }
              : reply
          )
        );
      } else {
        // Add the new reply to the main replies list
        setReplies((prev) => [...(prev || []), newReply]);
      }

      // Update discussion reply count
      setDiscussion((prev) =>
        prev
          ? {
              ...prev,
              replies_count: (prev.replies_count || 0) + 1,
            }
          : null
      );

      // Reset form
      setReplyForm({ content: "", mentions: [] });
      setReplyingTo(null);
      setShowReplyDialog(false);

      toast.success(t("community.discussion_detail.reply_posted_successfully"));
    } catch (error: any) {
      toast.error(
        error.message || t("community.discussion_detail.failed_to_post_reply")
      );
    } finally {
      setIsCreatingReply(false);
    }
  };

  const handleReplyToReply = (reply: ReplyType) => {
    setReplyingTo(reply);
    setReplyForm((prev) => ({
      ...prev,
      content: `@${reply.created_by_user?.first_name || "Unknown"} ${
        reply.created_by_user?.last_name || "User"
      } `,
    }));
    setShowReplyDialog(true);
  };

  const handleReportContent = (
    entityType: "DISCUSSION" | "REPLY",
    entityId: string
  ) => {
    setReportingEntity({ type: entityType, id: entityId });
    setReportReason("");
    setShowReportDialog(true);
  };

  const handleSubmitReport = async () => {
    if (!reportingEntity || !reportReason.trim()) {
      toast.error(t("community.discussion_detail.report_reason_required"));
      return;
    }

    try {
      setIsReporting(true);
      const reportData: ReportRequest = {
        school_id: user?.school_id || "",
        entity_type: reportingEntity.type,
        report_type: "INAPPROPRIATE_CONTENT",
        entity_id: reportingEntity.id,
        reason: reportReason.trim(),
        description: "Content reported by user",
      };

      await communityService.reportContent(reportData);
      toast.success(
        t("community.discussion_detail.content_reported_successfully")
      );
      setShowReportDialog(false);
      setReportingEntity(null);
      setReportReason("");
    } catch (error: any) {
      toast.error(
        error.message ||
          t("community.discussion_detail.failed_to_report_content")
      );
    } finally {
      setIsReporting(false);
    }
  };

  const handlePinDiscussion = async () => {
    if (!discussion) return;

    try {
      await communityService.togglePin(discussion._id);
      setDiscussion((prev) =>
        prev ? { ...prev, is_pinned: !prev.is_pinned } : null
      );
      toast.success(
        discussion.is_pinned
          ? t("community.discussion_detail.discussion_unpinned")
          : t("community.discussion_detail.discussion_pinned")
      );
    } catch (error: any) {
      toast.error(
        error.message || t("community.discussion_detail.failed_to_toggle_pin")
      );
    }
  };

  const formatDate = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  const translateRole = (role: string) => {
    const roleKey = role.toLowerCase();
    return t(`community.roles.${roleKey}`) || role;
  };

  // Edit and Delete handlers
  const handleEditDiscussion = () => {
    setEditingDiscussion(discussion);
    setShowEditDiscussionDialog(true);
  };

  const handleEditReply = (reply: ReplyType) => {
    setEditingReply(reply);
    setShowEditReplyDialog(true);
  };

  const handleDeleteDiscussion = () => {
    setDeletingDiscussion(discussion);
    setShowDeleteDiscussionDialog(true);
  };

  const handleDeleteReply = (reply: ReplyType) => {
    setDeletingReply(reply);
    setShowDeleteReplyDialog(true);
  };

  const handleConfirmDeleteDiscussion = async () => {
    if (!deletingDiscussion) return;

    try {
      setIsDeletingDiscussion(true);
      const result = await communityService.deleteDiscussion(
        deletingDiscussion._id
      );
      toast.success(result.message);
      onBack(); // Go back to discussion list
    } catch (error: any) {
      toast.error(t("community.failed_to_delete_discussion"));
      console.error("Delete discussion error:", error);
    } finally {
      setIsDeletingDiscussion(false);
      setShowDeleteDiscussionDialog(false);
      setDeletingDiscussion(null);
    }
  };

  const handleConfirmDeleteReply = async () => {
    if (!deletingReply) return;

    try {
      setIsDeletingReply(true);
      const result = await communityService.deleteReply(deletingReply._id);
      toast.success(result.message);
      setReplies((prev) =>
        (prev || []).filter((r) => r._id !== deletingReply._id)
      );
    } catch (error: any) {
      toast.error(t("community.failed_to_delete_reply"));
      console.error("Delete reply error:", error);
    } finally {
      setIsDeletingReply(false);
      setShowDeleteReplyDialog(false);
      setDeletingReply(null);
    }
  };

  const handleDiscussionUpdated = (updatedDiscussion: Discussion) => {
    // Update the local state immediately with the updated discussion
    setDiscussion(updatedDiscussion);
  };

  const handleReplyUpdated = (updatedReply: ReplyType) => {
    // Check if this is a main reply or a sub-reply
    if (updatedReply.parent_reply_id) {
      // This is a sub-reply - update it in the sub-replies
      setSubReplies((prev) => {
        const updatedSubReplies = { ...prev };
        const parentId = updatedReply.parent_reply_id!;

        if (updatedSubReplies[parentId]) {
          updatedSubReplies[parentId] = updatedSubReplies[parentId].map(
            (subReply) =>
              subReply._id === updatedReply._id ? updatedReply : subReply
          );
        }

        return updatedSubReplies;
      });
    } else {
      // This is a main reply - update it in the main replies
      setReplies((prev) =>
        (prev || []).map((reply) =>
          reply._id === updatedReply._id ? updatedReply : reply
        )
      );
    }
  };

  const isCurrentUserAuthor = (entity: Discussion | ReplyType) => {
    if ("created_by" in entity) {
      return user?.id === entity.created_by;
    }
    return false;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {t("community.discussion_detail.loading_discussion")}
          </p>
        </div>
      </div>
    );
  }

  if (!discussion) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">
          {t("community.discussion_detail.discussion_not_found")}
        </p>
        <Button onClick={onBack} className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("community.discussion_detail.go_back")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 p-0 sm:p-6">
      {/* Back Button */}
      <Button variant="ghost" onClick={onBack} className="">
        <ArrowLeft className="w-4 h-4 mr-2" />
        <span className="hidden sm:inline">
          {t("community.discussion_detail.back_to_discussions")}
        </span>
        <span className="sm:hidden">
          {t("community.discussion_detail.go_back")}
        </span>
      </Button>

      {/* Discussion Header */}
      <Card>
        <CardHeader className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {discussion.is_pinned && (
                  <Pin className="w-4 h-4 text-blue-600 flex-shrink-0" />
                )}
                <Badge variant="outline" className="text-xs">
                  {discussion.type}
                </Badge>
                {discussion.is_archived && (
                  <Badge variant="secondary" className="text-xs">
                    Archived
                  </Badge>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                {discussion.title}
              </h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500">
                <div className="flex items-center gap-2">
                  <Avatar className="w-6 h-6">
                    <AvatarImage
                      src={
                        discussion.created_by_user?.profile_pic
                          ? process.env.NEXT_PUBLIC_NODE_ENV === "production"
                            ? discussion.created_by_user.profile_pic
                            : `${
                                process.env.NEXT_PUBLIC_API_BASE_URL ||
                                "https://api.ai-professor.websitetestingbox.com"
                              }/${discussion.created_by_user.profile_pic}`
                          : getAvatarUrl(
                              discussion.created_by_user?.first_name,
                              discussion.created_by_user?.last_name
                            ) || "/placeholder.svg"
                      }
                    />
                    <AvatarFallback>
                      {discussion.created_by_user?.first_name?.[0] || "U"}
                      {discussion.created_by_user?.last_name?.[0] || "N"}
                    </AvatarFallback>
                  </Avatar>
                  <span>
                    {discussion.created_by_user?.first_name || "Unknown"}{" "}
                    {discussion.created_by_user?.last_name || "User"}
                  </span>
                </div>
                <span className="hidden sm:inline">•</span>
                <span>{formatDate(discussion.created_at)}</span>
                <span className="hidden sm:inline">•</span>
                <span>
                  {translateRole(discussion.created_by_user?.role || "Unknown")}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handlePinDiscussion}
                className={`${
                  discussion.is_pinned ? "text-blue-600" : ""
                } h-8 w-8 p-0`}
              >
                <Pin className="w-4 h-4" />
              </Button>
              {isCurrentUserAuthor(discussion) && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEditDiscussion}
                    className="text-blue-600 hover:text-blue-700 h-8 w-8 p-0"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDeleteDiscussion}
                    className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  handleReportContent("DISCUSSION", discussion._id)
                }
                className="h-8 w-8 p-0"
              >
                <Flag className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="prose max-w-none mb-4 sm:mb-6">
            <MentionRenderer
              content={discussion.content}
              className="text-gray-700 text-sm sm:text-base"
            />
          </div>

          {/* Tags */}
          {discussion.tags && discussion.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 sm:gap-2 mb-4">
              {discussion.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Meeting Information */}
          {discussion.meeting_link && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center space-x-2 mb-2">
                <Video className="w-4 h-4 text-blue-600" />
                <span className="font-medium text-blue-900">
                  Meeting Scheduled
                </span>
              </div>
              <div className="space-y-1 text-sm text-blue-800">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>{discussion.meeting_platform}</span>
                </div>
                {discussion.meeting_scheduled_at && (
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4" />
                    <span>{formatDate(discussion.meeting_scheduled_at)}</span>
                  </div>
                )}
                <a
                  href={discussion.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Join Meeting
                </a>
              </div>
            </div>
          )}

          {/* Attachments */}
          {discussion.attachments && discussion.attachments.length > 0 && (
            <div className="mb-3">
              <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                {t("community.attachments") || "Attachments"} (
                {discussion.attachments.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {discussion.attachments.map((attachment) => (
                  <div
                    key={attachment._id}
                    className="flex items-center p-2 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors cursor-pointer group"
                    onClick={() => {
                      // Open attachment in new tab or download
                      const fullUrl = attachment.file_url.startsWith("http")
                        ? attachment.file_url
                        : `${
                            process.env.NEXT_PUBLIC_API_BASE_URL ||
                            "https://api.ai-professor.websitetestingbox.com"
                          }/${attachment.file_url}`;
                      window.open(fullUrl, "_blank");
                    }}
                  >
                    <div className="flex-shrink-0 mr-2">
                      {attachment.mime_type.startsWith("image/") ? (
                        <img
                          src={
                            attachment.file_url.startsWith("http")
                              ? attachment.file_url
                              : `${
                                  process.env.NEXT_PUBLIC_API_BASE_URL ||
                                  "https://api.ai-professor.websitetestingbox.com"
                                }/${attachment.file_url}`
                          }
                          alt={attachment.original_filename}
                          className="w-8 h-8 object-cover rounded border"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = "none";
                          }}
                        />
                      ) : (
                        <FileText className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900 truncate group-hover:text-blue-600">
                        {attachment.original_filename}
                      </p>
                    </div>
                    <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLikeDiscussion}
                className={
                  discussion.has_liked ? "text-red-600 hover:text-red-700" : ""
                }
              >
                <Heart
                  className={`w-4 h-4 mr-1 ${
                    discussion.has_liked ? "fill-current text-red-600" : ""
                  }`}
                />
                {discussion.like_count || discussion.likes_count || 0}
              </Button>
              <Button variant="ghost" size="sm">
                <MessageCircle className="w-4 h-4 mr-1" />
                {discussion.reply_count || 0}{" "}
                {t("community.discussion_detail.replies_count")}
              </Button>
            </div>
            <Button onClick={() => setShowReplyDialog(true)}>
              <Reply className="w-4 h-4 mr-2" />
              {t("community.discussion_detail.add_reply")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Replies Section */}
      <div className="space-y-4">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
          {t("community.discussion_detail.replies")}{" "}
        </h2>

        {!replies || replies.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {t("community.discussion_detail.no_replies_yet")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {replies.map((reply) => (
              <div key={reply._id}>
                <Card className="">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-start space-x-3">
                      <Avatar className="w-8 h-8 flex-shrink-0">
                        <AvatarImage
                          src={
                            reply.created_by_user?.profile_pic
                              ? process.env.NEXT_PUBLIC_NODE_ENV ===
                                "production"
                                ? reply.created_by_user.profile_pic
                                : `${
                                    process.env.NEXT_PUBLIC_API_BASE_URL ||
                                    "https://api.ai-professor.websitetestingbox.com"
                                  }/${reply.created_by_user.profile_pic}`
                              : getAvatarUrl(
                                  reply.created_by_user?.first_name,
                                  reply.created_by_user?.last_name
                                ) || "/placeholder.svg"
                          }
                        />
                        <AvatarFallback>
                          {reply.created_by_user?.first_name?.[0] || "U"}
                          {reply.created_by_user?.last_name?.[0] || "N"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="font-medium text-gray-900 text-sm sm:text-base">
                              {reply.created_by_user?.first_name || "Unknown"}{" "}
                              {reply.created_by_user?.last_name || "User"}
                            </span>
                            <Badge variant="outline" className="text-xs w-fit">
                              {translateRole(
                                reply.created_by_user?.role || "Unknown"
                              )}
                            </Badge>
                            <span className="text-xs sm:text-sm text-gray-500">
                              {formatDate(reply.created_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReplyToReply(reply)}
                              className="h-7 w-7 p-0"
                            >
                              <Reply className="w-3 h-3" />
                            </Button>
                            {isCurrentUserAuthor(reply) && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditReply(reply)}
                                  className="text-blue-600 hover:text-blue-700 h-7 w-7 p-0"
                                >
                                  <Edit className="w-3 h-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteReply(reply)}
                                  className="text-red-600 hover:text-red-700 h-7 w-7 p-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleReportContent("REPLY", reply._id)
                              }
                              className="h-7 w-7 p-0"
                            >
                              <Flag className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                        <div className="prose max-w-none mb-3">
                          <MentionRenderer
                            content={reply.content}
                            className="text-gray-700 text-sm sm:text-base"
                          />
                        </div>

                        {/* Reply Actions */}
                        <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleLikeReply(reply._id)}
                              className={`${
                                reply.has_liked
                                  ? "text-red-600 hover:text-red-700"
                                  : ""
                              } h-7 w-7 p-0 sm:h-auto sm:w-auto sm:px-3`}
                            >
                              <ThumbsUp
                                className={`w-3 h-3 ${
                                  reply.has_liked
                                    ? "fill-current text-red-600"
                                    : ""
                                } sm:mr-1`}
                              />
                              <span className="hidden sm:inline">
                                {reply.like_count || reply.likes_count || 0}
                              </span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReplyToReply(reply)}
                              className="h-7 w-7 p-0 sm:h-auto sm:w-auto sm:px-3"
                            >
                              <Reply className="w-3 h-3 sm:mr-1" />
                              <span className="hidden sm:inline">
                                {t("community.discussion_detail.add_reply")}
                              </span>
                            </Button>
                            {(reply.has_sub_replies ||
                              (reply.sub_reply_count &&
                                reply.sub_reply_count > 0)) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleSubReplies(reply._id)}
                                className="text-blue-600 hover:text-blue-700 h-7 w-7 p-0 sm:h-auto sm:w-auto sm:px-3"
                              >
                                {loadingSubReplies.has(reply._id) ? (
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 sm:mr-1"></div>
                                ) : expandedReplies.has(reply._id) ? (
                                  <ChevronDown className="w-3 h-3 sm:mr-1" />
                                ) : (
                                  <ChevronRight className="w-3 h-3 sm:mr-1" />
                                )}
                                <span className="hidden sm:inline">
                                  {reply.sub_reply_count || 0}{" "}
                                  {t("community.discussion_detail.sub_replies")}
                                </span>
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Sub-replies */}
                {expandedReplies.has(reply._id) && subReplies[reply._id] && (
                  <div className="ml-2 sm:ml-4 mt-2 space-y-2">
                    {subReplies[reply._id].map((subReply) => (
                      <Card key={subReply._id} className="">
                        <CardContent className="p-3">
                          <div className="flex items-start space-x-3">
                            <Avatar className="w-6 h-6">
                              <AvatarImage
                                src={
                                  subReply.created_by_user?.profile_pic
                                    ? process.env.NEXT_PUBLIC_NODE_ENV ===
                                      "production"
                                      ? subReply.created_by_user.profile_pic
                                      : `${
                                          process.env
                                            .NEXT_PUBLIC_API_BASE_URL ||
                                          "https://api.ai-professor.websitetestingbox.com"
                                        }/${
                                          subReply.created_by_user.profile_pic
                                        }`
                                    : getAvatarUrl(
                                        subReply.created_by_user?.first_name,
                                        subReply.created_by_user?.last_name
                                      ) || "/placeholder.svg"
                                }
                              />
                              <AvatarFallback>
                                {subReply.created_by_user?.first_name?.[0] ||
                                  "U"}
                                {subReply.created_by_user?.last_name?.[0] ||
                                  "N"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium text-gray-900 text-sm">
                                    {subReply.created_by_user?.first_name ||
                                      "Unknown"}{" "}
                                    {subReply.created_by_user?.last_name ||
                                      "User"}
                                  </span>
                                  <Badge variant="outline" className="text-xs">
                                    {translateRole(
                                      subReply.created_by_user?.role ||
                                        "Unknown"
                                    )}
                                  </Badge>
                                  <span className="text-xs text-gray-500">
                                    {formatDate(subReply.created_at)}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  {isCurrentUserAuthor(subReply) && (
                                    <>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleEditReply(subReply)
                                        }
                                        className="text-blue-600 hover:text-blue-700"
                                      >
                                        <Edit className="w-3 h-3" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleDeleteReply(subReply)
                                        }
                                        className="text-red-600 hover:text-red-700"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    </>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      handleReportContent("REPLY", subReply._id)
                                    }
                                  >
                                    <Flag className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                              <div className="prose max-w-none mb-2">
                                <MentionRenderer
                                  content={subReply.content}
                                  className="text-gray-700 text-sm"
                                />
                              </div>

                              {/* Sub-reply Actions */}
                              <div className="flex items-center space-x-4 text-xs text-gray-500">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleLikeReply(subReply._id)}
                                  className={
                                    subReply.has_liked
                                      ? "text-red-600 hover:text-red-700"
                                      : ""
                                  }
                                >
                                  <ThumbsUp
                                    className={`w-3 h-3 mr-1 ${
                                      subReply.has_liked
                                        ? "fill-current text-red-600"
                                        : ""
                                    }`}
                                  />
                                  {subReply.like_count ||
                                    subReply.likes_count ||
                                    0}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Load More Replies */}
        {hasMoreReplies && (
          <div className="text-center">
            <Button
              variant="outline"
              onClick={() => loadReplies(currentPage + 1)}
            >
              {t("community.discussion_detail.load_more_replies")}
            </Button>
          </div>
        )}
      </div>

      {/* Reply Dialog */}
      <Dialog open={showReplyDialog} onOpenChange={setShowReplyDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {replyingTo
                ? `${t("community.discussion_detail.reply_to")} ${
                    replyingTo.created_by_user?.first_name || "Unknown"
                  } ${replyingTo.created_by_user?.last_name || "User"}`
                : t("community.discussion_detail.add_reply")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="reply-content">
                {t("community.discussion_detail.your_reply")}
              </Label>
              <div className="mt-1">
                <MentionInput
                  value={replyForm.content}
                  onChange={(content, mentions) =>
                    setReplyForm((prev) => ({
                      ...prev,
                      content,
                      mentions,
                    }))
                  }
                  placeholder={t("community.discussion_detail.write_reply")}
                  rows={6}
                  className="mt-1"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {t("community.discussion_detail.type_to_mention")}
              </p>
            </div>

            {replyingTo && (
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">
                  {t("community.discussion_detail.replying_to")}
                </p>
                <p className="text-sm">{replyingTo.content}</p>
              </div>
            )}

            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowReplyDialog(false);
                  setReplyingTo(null);
                  setReplyForm({ content: "", mentions: [] });
                }}
              >
                {t("community.cancel")}
              </Button>
              <Button
                onClick={handleCreateReply}
                disabled={isCreatingReply || !replyForm.content.trim()}
              >
                {isCreatingReply ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {t("community.discussion_detail.posting")}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    {t("community.discussion_detail.post_reply")}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Discussion Dialog */}
      <EditDiscussion
        discussion={editingDiscussion}
        isOpen={showEditDiscussionDialog}
        onClose={() => {
          setShowEditDiscussionDialog(false);
          setEditingDiscussion(null);
        }}
        onDiscussionUpdated={handleDiscussionUpdated}
      />

      {/* Edit Reply Dialog */}
      <EditReply
        reply={editingReply}
        isOpen={showEditReplyDialog}
        onClose={() => {
          setShowEditReplyDialog(false);
          setEditingReply(null);
        }}
        onReplyUpdated={handleReplyUpdated}
      />

      {/* Delete Discussion Confirmation Dialog */}
      <DeleteConfirmation
        isOpen={showDeleteDiscussionDialog}
        onClose={() => {
          setShowDeleteDiscussionDialog(false);
          setDeletingDiscussion(null);
        }}
        onConfirm={handleConfirmDeleteDiscussion}
        title={t("community.delete_discussion")}
        message={t("community.confirm_delete_discussion")}
        isDeleting={isDeletingDiscussion}
      />

      {/* Delete Reply Confirmation Dialog */}
      <DeleteConfirmation
        isOpen={showDeleteReplyDialog}
        onClose={() => {
          setShowDeleteReplyDialog(false);
          setDeletingReply(null);
        }}
        onConfirm={handleConfirmDeleteReply}
        title={t("community.delete_reply")}
        message={t("community.confirm_delete_reply")}
        isDeleting={isDeletingReply}
      />

      {/* Report Content Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {t("community.discussion_detail.report_content")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="report-reason">
                {t("community.discussion_detail.report_reason")}
              </Label>
              <Textarea
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder={t(
                  "community.discussion_detail.enter_report_reason"
                )}
                rows={4}
                className="mt-1"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowReportDialog(false);
                  setReportingEntity(null);
                  setReportReason("");
                }}
              >
                {t("community.discussion_detail.cancel_report")}
              </Button>
              <Button
                onClick={handleSubmitReport}
                disabled={isReporting || !reportReason.trim()}
              >
                {isReporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {t("community.discussion_detail.submitting_report")}
                  </>
                ) : (
                  t("community.discussion_detail.submit_report")
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
