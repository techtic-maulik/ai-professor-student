"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "react-i18next";
import {
  Search,
  Plus,
  Heart,
  MessageCircle,
  Pin,
  Reply,
  MoreHorizontal,
  Flag,
  Share,
  Bookmark,
  Eye,
  Edit,
  Trash2,
  Video,
  Calendar,
  Clock,
  HelpCircle,
  Megaphone,
  CalendarDays,
  FileText,
} from "lucide-react";
import {
  communityService,
  Discussion,
  Reply as ReplyType,
  CreateDiscussionRequest,
  CreateReplyRequest,
} from "@/services/community.service";

import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

import { CreateDiscussion } from "./CreateDiscussion";
import { EditDiscussion } from "./EditDiscussion";
import { DeleteConfirmation } from "./DeleteConfirmation";
import { MentionRenderer } from "./MentionRenderer";
import { useAuth } from "@/contexts/auth-context";
import { getAvatarUrl } from "@/lib/avatar-utils";

interface ForumPost {
  id: string;
  title: string;
  content: string;
  author: {
    name: string;
    avatar: string;
    role: string;
  };
  timestamp: string;
  category: string;
  tags: string[];
  likes: number;
  replies: number;
  views: number;
  isPinned: boolean;
  isResolved: boolean;
  cohort?: string;
}

interface ForumInterfaceProps {
  searchTerm: string;
  selectedCategory: string;
  sortBy: string;
  onSearchChange: (term: string) => void;
  onCategoryChange: (category: string) => void;
  onSortChange: (sort: string) => void;
  onCreatePost: () => void;
  posts?: ForumPost[];
  schoolId: string;
}

interface CreateDiscussionFormData {
  title: string;
  content: string;
  type: "DISCUSSION" | "ANNOUNCEMENT" | "QUESTION";
  tags: string[];
  meeting_link?: string;
  meeting_platform?: "GOOGLE_MEET" | "ZOOM" | "TEAMS" | "SKYPE";
  meeting_scheduled_at?: string;
  meeting_duration_minutes?: number;
}

interface CreateReplyFormData {
  content: string;
  mentions: string[];
}

export function ForumInterface({
  searchTerm,
  selectedCategory,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onCreatePost,
  posts = [],
  schoolId,
}: ForumInterfaceProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const locale = (params.locale as string) || "en";

  // State for real data
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // State for tag filtering
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // State for edit/delete functionality
  const [editingDiscussion, setEditingDiscussion] = useState<Discussion | null>(
    null
  );
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [deletingDiscussion, setDeletingDiscussion] =
    useState<Discussion | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Report dialog state
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportingDiscussion, setReportingDiscussion] =
    useState<Discussion | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  // Load discussions from API
  useEffect(() => {
    loadDiscussions();
  }, [searchTerm, selectedCategory, sortBy, selectedTags, currentPage]);

  // Load available tags
  useEffect(() => {
    loadAvailableTags();
  }, []);

  const loadDiscussions = async () => {
    try {
      setIsLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        search: searchTerm || undefined,
        type: selectedCategory !== "all" ? selectedCategory : undefined,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
        sortBy:
          sortBy === "recent"
            ? "created_at"
            : sortBy === "popular"
            ? "like_count"
            : "reply_count",
        sortOrder: "desc" as const,
      };

      const result = await communityService.getDiscussions(params);

      if (currentPage === 1) {
        // Sort discussions: pinned first, then by creation date
        const sortedDiscussions = result.discussions.sort((a, b) => {
          // First sort by pin status (pinned discussions go to top)
          if (a.is_pinned && !b.is_pinned) return -1;
          if (!a.is_pinned && b.is_pinned) return 1;

          // Then sort by creation date (newest first)
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        });
        setDiscussions(sortedDiscussions);
      } else {
        // For pagination, merge and sort all discussions
        setDiscussions((prev) => {
          const allDiscussions = [...prev, ...result.discussions];
          return allDiscussions.sort((a, b) => {
            // First sort by pin status (pinned discussions go to top)
            if (a.is_pinned && !b.is_pinned) return -1;
            if (!a.is_pinned && b.is_pinned) return 1;

            // Then sort by creation date (newest first)
            return (
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
            );
          });
        });
      }

      setHasMore(result.page < result.totalPages);
    } catch (error: any) {
      toast.error(error.message || t("community.failed_to_load_discussions"));
    } finally {
      setIsLoading(false);
    }
  };

  const loadAvailableTags = async () => {
    try {
      const tags = await communityService.getTags();
      // Clean tags by removing any # prefixes that might come from the API
      const cleanTags = tags.map((tag) =>
        tag.startsWith("#") ? tag.slice(1) : tag
      );
      setAvailableTags(cleanTags);
    } catch (error: any) {
      console.error("Failed to load tags:", error);
      // Don't show error toast for tags as it's not critical
    }
  };

  const handleTagToggle = (tag: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((t) => t !== tag);
      } else {
        return [...prev, tag];
      }
    });
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearAllTags = () => {
    setSelectedTags([]);
    setCurrentPage(1);
  };

  const handleLikeDiscussion = async (discussionId: string) => {
    try {
      const result = await communityService.toggleLike(
        "DISCUSSION",
        discussionId
      );
      setDiscussions((prev) =>
        prev.map((discussion) =>
          discussion._id === discussionId
            ? {
                ...discussion,
                has_liked: result.is_liked,
                like_count:
                  result.like_count === -1
                    ? result.is_liked
                      ? (discussion.like_count || 0) + 1
                      : Math.max(0, (discussion.like_count || 0) - 1)
                    : result.like_count,
              }
            : discussion
        )
      );
      toast.success(
        result.is_liked
          ? t("community.discussion_liked")
          : t("community.discussion_unliked")
      );
    } catch (error: any) {
      toast.error(error.message || t("community.failed_to_like_discussion"));
    }
  };

  const handlePinDiscussion = async (discussionId: string) => {
    try {
      await communityService.togglePin(discussionId);
      setDiscussions((prev) => {
        // Update the pin status
        const updatedDiscussions = prev.map((discussion) =>
          discussion._id === discussionId
            ? { ...discussion, is_pinned: !discussion.is_pinned }
            : discussion
        );

        // Sort discussions: pinned first, then by creation date
        return updatedDiscussions.sort((a, b) => {
          // First sort by pin status (pinned discussions go to top)
          if (a.is_pinned && !b.is_pinned) return -1;
          if (!a.is_pinned && b.is_pinned) return 1;

          // Then sort by creation date (newest first)
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        });
      });
      toast.success(t("community.pin_status_updated"));
    } catch (error: any) {
      toast.error(error.message || t("community.failed_to_update_pin_status"));
    }
  };

  const handleReportDiscussion = (discussion: Discussion) => {
    setReportingDiscussion(discussion);
    setReportReason("");
    setShowReportDialog(true);
  };

  const handleSubmitReport = async () => {
    if (!reportingDiscussion || !reportReason.trim()) {
      toast.error(t("community.discussion_detail.report_reason_required"));
      return;
    }

    try {
      setIsReporting(true);
      const reportData = {
        school_id: user?.school_id || "",
        entity_type: "DISCUSSION" as const,
        report_type: "INAPPROPRIATE_CONTENT",
        entity_id: reportingDiscussion._id,
        reason: reportReason.trim(),
        description: "Content reported by user",
      };

      await communityService.reportContent(reportData);
      toast.success(
        t("community.discussion_detail.content_reported_successfully")
      );
      setShowReportDialog(false);
      setReportingDiscussion(null);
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

  const handleDiscussionClick = (discussion: Discussion) => {
    router.push(`/${locale}/community/${discussion._id}`);
  };

  const handleDiscussionCreated = () => {
    // Refresh the list
    setCurrentPage(1);
    loadDiscussions();
  };

  const handleDiscussionUpdated = () => {
    // Refresh the list
    setCurrentPage(1);
    loadDiscussions();
  };

  const handleEditDiscussion = (discussion: Discussion) => {
    setEditingDiscussion(discussion);
    setShowEditDialog(true);
  };

  const handleDeleteDiscussion = (discussion: Discussion) => {
    setDeletingDiscussion(discussion);
    setShowDeleteDialog(true);
  };

  const handleConfirmDeleteDiscussion = async () => {
    if (!deletingDiscussion) return;

    try {
      setIsDeleting(true);
      const result = await communityService.deleteDiscussion(
        deletingDiscussion._id
      );
      toast.success(result.message);
      setDiscussions((prev) =>
        prev.filter((d) => d._id !== deletingDiscussion._id)
      );
      setShowDeleteDialog(false);
      setDeletingDiscussion(null);
    } catch (error: any) {
      toast.error(t("community.failed_to_delete_discussion"));
      console.error("Delete discussion error:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const isCurrentUserAuthor = (discussion: Discussion) => {
    return user?.id === discussion.created_by;
  };

  const formatDate = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  const translateRole = (role: string) => {
    const roleKey = role.toLowerCase();
    return t(`community.roles.${roleKey}`) || role;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return `0 ${t("community.bytes") || "B"}`;
    const k = 1024;
    const sizes = [
      t("community.bytes") || "B",
      t("community.kb") || "KB",
      t("community.mb") || "MB",
      t("community.gb") || "GB",
    ];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Skeleton component for discussion cards
  const DiscussionSkeleton = () => (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4 mb-3" />
            <div className="flex flex-wrap gap-2 mb-3">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-14" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-16" />
              </div>
              <div className="flex items-center space-x-4">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  // Get categories from discussions
  const categories = ["all", "DISCUSSION", "ANNOUNCEMENT", "QUESTION"];

  return (
    <div className="space-y-6">
      {/* Forum Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-4">
            {/* Search and Filters Row */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder={t("community.search_posts")}
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select
                  value={selectedCategory}
                  onValueChange={onCategoryChange}
                >
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder={t("community.category")} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category: string) => (
                      <SelectItem key={category} value={category}>
                        {category === "all"
                          ? t("community.all_categories")
                          : category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={onSortChange}>
                  <SelectTrigger className="w-full sm:w-32">
                    <SelectValue placeholder={t("community.sort_by")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recent">
                      {t("community.recent")}
                    </SelectItem>
                    <SelectItem value="popular">
                      {t("community.popular")}
                    </SelectItem>
                    <SelectItem value="replies">
                      {t("community.most_replies")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Tag Filter */}
            {availableTags.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-gray-700">
                    Filter by Tags
                  </Label>
                  {selectedTags.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearAllTags}
                      className="text-xs h-6 px-2"
                    >
                      Clear All
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant={
                        selectedTags.includes(tag) ? "default" : "outline"
                      }
                      className={`cursor-pointer transition-colors ${
                        selectedTags.includes(tag)
                          ? "bg-blue-600 hover:bg-blue-700 text-white"
                          : "hover:bg-gray-100"
                      }`}
                      onClick={() => handleTagToggle(tag)}
                    >
                      #{tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Create Discussion Button */}
            <div className="flex justify-center lg:justify-end">
              <CreateDiscussion
                schoolId={schoolId}
                onSuccess={handleDiscussionCreated}
                onCancel={() => {}}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Forum Posts */}
      <div className="space-y-4">
        {isLoading && currentPage === 1 ? (
          // Show skeleton loading state for initial load
          <>
            <DiscussionSkeleton />
            <DiscussionSkeleton />
            <DiscussionSkeleton />
            <DiscussionSkeleton />
            <DiscussionSkeleton />
          </>
        ) : !discussions || discussions.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {t("community.no_discussions_message")}
              </p>
            </CardContent>
          </Card>
        ) : (
          discussions.map((discussion) => (
            <Card
              key={discussion._id}
              className={`hover:shadow-md transition-shadow ${
                discussion.type === "ANNOUNCEMENT"
                  ? "border-2 border-yellow-400 bg-yellow-50/50"
                  : discussion.type === "QUESTION"
                  ? "border-2 border-blue-400 bg-blue-50/50"
                  : discussion.type === "MEETING"
                  ? "border-2 border-purple-400 bg-purple-50/50"
                  : ""
              }`}
            >
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start space-x-3 sm:space-x-4">
                  <div className="flex-1 min-w-0">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {discussion.is_pinned && (
                          <Pin className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        )}
                        {discussion.type === "ANNOUNCEMENT" && (
                          <div className="flex items-center gap-1 px-2 py-1 bg-yellow-100 border border-yellow-300 rounded-full">
                            <Megaphone className="w-3 h-3 text-yellow-800" />
                            <span className="text-yellow-800 text-xs font-medium">
                              {t("community.announcement")}
                            </span>
                          </div>
                        )}
                        {discussion.type === "QUESTION" && (
                          <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 border border-blue-300 rounded-full">
                            <HelpCircle className="w-3 h-3 text-blue-800" />
                            <span className="text-blue-800 text-xs font-medium">
                              {t("community.question")}
                            </span>
                          </div>
                        )}
                        {discussion.type === "MEETING" && (
                          <div className="flex items-center gap-1 px-2 py-1 bg-purple-100 border border-purple-300 rounded-full">
                            <CalendarDays className="w-3 h-3 text-purple-800" />
                            <span className="text-purple-800 text-xs font-medium">
                              {t("community.meeting")}
                            </span>
                          </div>
                        )}

                        <h3
                          className={`text-base sm:text-lg font-semibold cursor-pointer line-clamp-2 ${
                            discussion.type === "ANNOUNCEMENT"
                              ? "text-yellow-800 hover:text-yellow-900"
                              : discussion.type === "QUESTION"
                              ? "text-blue-800 hover:text-blue-900"
                              : discussion.type === "MEETING"
                              ? "text-purple-800 hover:text-purple-900"
                              : "text-gray-900 hover:text-blue-600"
                          }`}
                          onClick={() => handleDiscussionClick(discussion)}
                        >
                          {discussion.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        {discussion.is_archived && (
                          <Badge variant="secondary" className="text-xs">
                            {t("community.archived")}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="text-gray-600 mb-3 line-clamp-2 text-sm sm:text-base">
                      <MentionRenderer content={discussion.content} />
                    </div>

                    {discussion.type === "MEETING" &&
                      discussion.meeting_link && (
                        <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Video className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-medium text-blue-800">
                              {t("community.meeting_information")}
                            </span>
                          </div>
                          <div className="space-y-2 text-sm">
                            {discussion.meeting_platform && (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-600">
                                  {t("community.platform")}:
                                </span>
                                <Badge variant="secondary" className="text-xs">
                                  {discussion.meeting_platform.replace(
                                    "_",
                                    " "
                                  )}
                                </Badge>
                              </div>
                            )}
                            {discussion.meeting_scheduled_at && (
                              <div className="flex items-center gap-2">
                                <Calendar className="w-3 h-3 text-gray-500" />
                                <span className="text-gray-600">
                                  {new Date(
                                    discussion.meeting_scheduled_at
                                  ).toLocaleDateString(locale, {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            )}
                            {discussion.meeting_duration_minutes && (
                              <div className="flex items-center gap-2">
                                <Clock className="w-3 h-3 text-gray-500" />
                                <span className="text-gray-600">
                                  {discussion.meeting_duration_minutes}{" "}
                                  {t("community.minutes")}
                                </span>
                              </div>
                            )}
                            {discussion.meeting_link && (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-600">
                                  {t("community.meeting_link")}:
                                </span>
                                <a
                                  href={discussion.meeting_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 underline text-xs truncate max-w-[400px]"
                                >
                                  {discussion.meeting_link}
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    {/* Tags */}
                    {discussion.tags && discussion.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 sm:gap-2 mb-3">
                        {discussion.tags.map((tag: string) => {
                          // Clean tag by removing any # prefixes
                          const cleanTag = tag.startsWith("#")
                            ? tag.slice(1)
                            : tag;
                          return (
                            <Badge
                              key={tag}
                              variant="outline"
                              className="text-xs"
                            >
                              #{cleanTag}
                            </Badge>
                          );
                        })}
                      </div>
                    )}

                    {/* Attachments */}
                    {discussion.attachments &&
                      discussion.attachments.length > 0 && (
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
                                  const fullUrl =
                                    attachment.file_url.startsWith("http")
                                      ? attachment.file_url
                                      : `${
                                          process.env
                                            .NEXT_PUBLIC_API_BASE_URL ||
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
                                              process.env
                                                .NEXT_PUBLIC_API_BASE_URL ||
                                              "https://api.ai-professor.websitetestingbox.com"
                                            }/${attachment.file_url}`
                                      }
                                      alt={attachment.original_filename}
                                      className="w-8 h-8 object-cover rounded border"
                                      onError={(e) => {
                                        const target =
                                          e.target as HTMLImageElement;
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

                    {/* Footer */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      {/* Author and Date */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs sm:text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Avatar className="flex-shrink-0 w-6 h-6">
                            <AvatarImage
                              src={
                                discussion.created_by_user?.profile_pic
                                  ? process.env.NEXT_PUBLIC_NODE_ENV ===
                                    "production"
                                    ? discussion.created_by_user.profile_pic
                                    : `${
                                        process.env.NEXT_PUBLIC_API_BASE_URL ||
                                        "https://api.ai-professor.websitetestingbox.com"
                                      }/${
                                        discussion.created_by_user.profile_pic
                                      }`
                                  : getAvatarUrl(
                                      discussion.created_by_user?.first_name,
                                      discussion.created_by_user?.last_name
                                    ) || "/placeholder.svg"
                              }
                            />
                            <AvatarFallback>
                              {discussion.created_by_user?.first_name
                                ?.split(" ")
                                ?.map((n: string) => n[0])
                                ?.join("") || t("community.unknown").charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span>
                            {discussion.created_by_user?.first_name ||
                              t("community.unknown")}{" "}
                            {discussion.created_by_user?.last_name || ""}
                          </span>
                          <span className="hidden sm:inline">•</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="sm:hidden">•</span>
                          <span>
                            {discussion.created_at
                              ? formatDate(discussion.created_at)
                              : t("community.unknown_date")}
                          </span>
                        </span>
                        <Badge variant="outline" className="text-xs w-fit">
                          {translateRole(
                            discussion.created_by_user?.role ||
                              t("community.user")
                          )}
                        </Badge>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between sm:justify-end gap-1 sm:gap-2">
                        {/* Primary Actions */}
                        <div className="flex items-center gap-1 sm:gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleLikeDiscussion(discussion._id)}
                            className={`${
                              discussion.has_liked ? "text-red-600" : ""
                            } h-8 w-8 sm:h-9 sm:w-auto p-0 sm:px-3`}
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                discussion.has_liked ? "fill-current" : ""
                              } sm:mr-1`}
                            />
                            <span className="hidden sm:inline">
                              {discussion.like_count || 0}
                            </span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDiscussionClick(discussion)}
                            className="h-8 w-8 sm:h-9 sm:w-auto p-0 sm:px-3"
                          >
                            <MessageCircle className="w-4 h-4 sm:mr-1" />
                            <span className="hidden sm:inline">
                              {discussion.reply_count || 0}
                            </span>
                          </Button>
                        </div>

                        {/* Secondary Actions */}
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePinDiscussion(discussion._id)}
                            className={`${
                              discussion.is_pinned ? "text-blue-600" : ""
                            } h-8 w-8 p-0`}
                          >
                            <Pin className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDiscussionClick(discussion)}
                            className="h-8 w-8 p-0"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReportDiscussion(discussion)}
                            className="h-8 w-8 p-0"
                          >
                            <Flag className="w-4 h-4" />
                          </Button>
                          {isCurrentUserAuthor(discussion) && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditDiscussion(discussion)}
                                className="text-blue-600 hover:text-blue-700 h-8 w-8 p-0"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleDeleteDiscussion(discussion)
                                }
                                className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}

        {/* Load More Button */}
        {hasMore && (
          <div className="text-center">
            {isLoading && currentPage > 1 ? (
              // Show skeleton for pagination loading
              <div className="space-y-4">
                <DiscussionSkeleton />
                <DiscussionSkeleton />
                <DiscussionSkeleton />
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={() => setCurrentPage((prev) => prev + 1)}
                disabled={isLoading}
              >
                {isLoading
                  ? t("community.loading")
                  : t("community.load_more_discussions")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Edit Discussion Dialog */}
      <EditDiscussion
        discussion={editingDiscussion}
        isOpen={showEditDialog}
        onClose={() => {
          setShowEditDialog(false);
          setEditingDiscussion(null);
        }}
        onDiscussionUpdated={handleDiscussionUpdated}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmation
        isOpen={showDeleteDialog}
        onClose={() => {
          setShowDeleteDialog(false);
          setDeletingDiscussion(null);
        }}
        onConfirm={handleConfirmDeleteDiscussion}
        title={t("community.delete_discussion")}
        message={t("community.confirm_delete_discussion")}
        isDeleting={isDeleting}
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
                  setReportingDiscussion(null);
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
