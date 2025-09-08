import { apiClient } from "@/lib/api";

// Types for Community API
export interface Discussion {
  _id: string;
  title: string;
  content: string;
  type: "DISCUSSION" | "ANNOUNCEMENT" | "QUESTION" | "MEETING";
  tags: string[];
  created_by: string;
  created_by_role: string;
  reply_count: number;
  view_count: number;
  like_count: number;
  status: string;
  archived_at?: string;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
  last_reply_at?: string;
  is_pinned: boolean;
  last_reply?: {
    _id: string;
    content: string;
    created_by: string;
    created_by_role: string;
    created_at: string;
    last_reply_user: {
      _id: string;
      first_name: string;
      last_name: string;
      email: string;
      role: string;
      profile_pic?: string;
    };
  };
  created_by_user: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
    profile_pic?: string;
  };
  is_unread: boolean;
  // Legacy properties for compatibility
  school_id?: string;
  attachments?: Attachment[];
  meeting_link?: string;
  meeting_platform?: "GOOGLE_MEET" | "ZOOM" | "TEAMS" | "SKYPE";
  meeting_scheduled_at?: string;
  meeting_duration_minutes?: number;
  author?: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
    profile_pic?: string;
  };
  likes_count?: number;
  replies_count?: number;
  is_liked?: boolean;
  has_liked?: boolean;
  is_archived?: boolean;
}

export interface Reply {
  _id: string;
  school_id?: string;
  discussion_id: string;
  content: string;
  parent_reply_id?: string;
  mentions: string[];
  attachments: Attachment[];
  created_by_user: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
    profile_pic?: string;
  };
  // Legacy property for compatibility
  author?: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
    profile_pic?: string;
  };
  likes_count?: number;
  like_count?: number;
  is_liked?: boolean;
  has_liked?: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
  created_by_role: string;
  sub_reply_count?: number;
  has_sub_replies?: boolean;
  is_unread?: boolean;
  status?: string;
  deleted_at?: string | null;
}

export interface Attachment {
  _id: string;
  original_filename: string;
  stored_filename: string;
  file_url: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

export interface CreateDiscussionRequest {
  school_id: string;
  title: string;
  content: string;
  type: "DISCUSSION" | "ANNOUNCEMENT" | "QUESTION" | "MEETING";
  tags: string[];
  mentions?: string[];
  attachments?: Array<{
    original_filename: string;
    stored_filename: string;
    file_url: string;
    mime_type: string;
    file_size: number;
  }>;
  meeting_link?: string;
  meeting_platform?: "GOOGLE_MEET" | "ZOOM" | "TEAMS" | "SKYPE";
  meeting_scheduled_at?: string;
  meeting_duration_minutes?: number;
}

export interface CreateReplyRequest {
  school_id: string;
  discussion_id: string;
  content: string;
  parent_reply_id?: string;
  mentions?: string[];
  attachments?: Attachment[];
}

export interface DiscussionsResponse {
  message: string;
  data: Discussion[];
  pagination_data: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface DiscussionResponse {
  message: string;
  data: Discussion;
}

export interface RepliesResponse {
  message: string;
  data: Reply[];
  pagination_data: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ReplyResponse {
  message: string;
  data: Reply;
}

export interface LikeResponse {
  message: string;
  liked?: boolean;
  data?: {
    liked: boolean;
    has_liked: boolean;
    like_count: number;
    liked_by_user?: {
      _id: string;
      first_name: string;
      last_name: string;
      email: string;
      image?: string | null;
      role: string;
    };
    action?: string;
  };
}

export interface ReportRequest {
  school_id: string;
  entity_type: "DISCUSSION" | "REPLY";
  entity_id: string;
  report_type: string;
  reason: string;
  description?: string;
}

export interface ExportResponse {
  success: boolean;
  data: {
    download_url?: string;
    base64_data?: string;
    filename: string;
  };
  message?: string;
}

export interface MentionsResponse {
  success: boolean;
  data: {
    members: Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      image?: string | null;
      mention_text: string;
      display_name: string;
      search_text: string;
    }>;
    total: number;
    filtered_total: number;
    search_term: string;
  };
  message?: string;
}

export interface UnreadCountsResponse {
  success: boolean;
  data: {
    discussions: number;
    replies: number;
    total: number;
  };
  message?: string;
}

export interface UpdateDiscussionRequest {
  title?: string;
  content?: string;
  type?: "DISCUSSION" | "ANNOUNCEMENT" | "QUESTION" | "MEETING";
  tags?: string[];
  attachments?: Attachment[];
  meeting_link?: string;
  meeting_platform?: "GOOGLE_MEET" | "ZOOM" | "TEAMS" | "SKYPE";
  meeting_scheduled_at?: string;
  meeting_duration_minutes?: number;
}

export interface UpdateReplyRequest {
  content: string;
  mentions?: string[];
}

class CommunityService {
  // Create a new discussion
  async createDiscussion(data: CreateDiscussionRequest): Promise<Discussion> {
    try {
      const response = await apiClient.post<DiscussionResponse>(
        "/community/discussions",
        data
      );

      if (!response.success || !response.data) {
        throw new Error(
          response.error || response.message || "Failed to create discussion"
        );
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Create discussion error:", error);
      throw new Error(error.message || "Failed to create discussion");
    }
  }

  // Get all discussions with filtering and pagination
  async getDiscussions(
    params: {
      page?: number;
      limit?: number;
      search?: string;
      type?: string;
      tags?: string[];
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = {}
  ): Promise<{
    discussions: Discussion[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryParams = new URLSearchParams();

      if (params.page) queryParams.append("page", params.page.toString());
      if (params.limit) queryParams.append("limit", params.limit.toString());
      if (params.search) queryParams.append("search", params.search);
      if (params.type) queryParams.append("type", params.type);
      if (params.tags && params.tags.length > 0) {
        // Send tags as a single comma-separated string
        queryParams.append("tags", params.tags.join(","));
      }
      if (params.sortBy) queryParams.append("sortBy", params.sortBy);
      if (params.sortOrder) queryParams.append("sortOrder", params.sortOrder);

      const endpoint = `/community/discussions${
        queryParams.toString() ? `?${queryParams.toString()}` : ""
      }`;
      const response = await apiClient.get<DiscussionsResponse>(endpoint);

      if (!response.success || !response.data) {
        throw new Error(
          response.error || response.message || "Failed to fetch discussions"
        );
      }

      // Transform the response to match the expected format
      const discussions = response.data.data.map((discussion: any) => ({
        ...discussion,
        // Map legacy properties for compatibility
        author: discussion.created_by_user,
        likes_count: discussion.like_count,
        replies_count: discussion.reply_count,
        is_liked: false, // This will be set by the API if user has liked it
        is_archived: !!discussion.archived_at,
      }));

      return {
        discussions,
        total: response.data.pagination_data.total,
        page: response.data.pagination_data.page,
        limit: response.data.pagination_data.limit,
        totalPages: response.data.pagination_data.totalPages,
      };
    } catch (error: any) {
      console.error("Get discussions error:", error);
      throw new Error(error.message || "Failed to fetch discussions");
    }
  }

  // Get all available tags for forum discussions
  async getTags(): Promise<string[]> {
    try {
      const response = await apiClient.get<{
        success: boolean;
        data: string[];
        message?: string;
      }>("/community/tags");

      if (!response.success || !response.data) {
        throw new Error(
          response.error || response.message || "Failed to fetch tags"
        );
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Get tags error:", error);
      throw new Error(error.message || "Failed to fetch tags");
    }
  }

  // Get a single discussion by ID
  async getDiscussion(id: string): Promise<Discussion> {
    try {
      const response = await apiClient.get<DiscussionResponse>(
        `/community/discussions/${id}`
      );

      if (!response.success || !response.data) {
        throw new Error(
          response.error || response.message || "Failed to fetch discussion"
        );
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Get discussion error:", error);
      throw new Error(error.message || "Failed to fetch discussion");
    }
  }

  // Create a reply to a discussion
  async createReply(data: CreateReplyRequest): Promise<Reply> {
    try {
      const response = await apiClient.post<ReplyResponse>(
        "/community/replies",
        data
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to create reply");
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Create reply error:", error);
      throw new Error(error.message || "Failed to create reply");
    }
  }

  // Get replies for a discussion
  async getReplies(
    discussionId: string,
    params: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = {}
  ): Promise<{
    replies: Reply[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryParams = new URLSearchParams();

      if (params.page) queryParams.append("page", params.page.toString());
      if (params.limit) queryParams.append("limit", params.limit.toString());
      if (params.sortBy) queryParams.append("sortBy", params.sortBy);
      if (params.sortOrder) queryParams.append("sortOrder", params.sortOrder);

      const endpoint = `/community/discussions/${discussionId}/replies${
        queryParams.toString() ? `?${queryParams.toString()}` : ""
      }`;
      const response = await apiClient.get(endpoint);

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch replies");
      }

      // Handle the actual API response structure
      // The API returns: { message, data: Reply[], pagination_data }
      // But apiClient wraps it in another data field
      const apiResponse = response.data;
      const replies = Array.isArray(apiResponse?.data) ? apiResponse.data : [];
      const paginationData = apiResponse?.pagination_data || {};

      return {
        replies: replies,
        total: paginationData.total || 0,
        page: paginationData.page || 1,
        limit: paginationData.limit || 10,
        totalPages: paginationData.totalPages || 1,
      };
    } catch (error: any) {
      console.error("Get replies error:", error);
      throw new Error(error.message || "Failed to fetch replies");
    }
  }

  // Get sub-replies for a specific reply
  async getSubReplies(
    replyId: string,
    params: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = {}
  ): Promise<{
    replies: Reply[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryParams = new URLSearchParams();

      if (params.page) queryParams.append("page", params.page.toString());
      if (params.limit) queryParams.append("limit", params.limit.toString());
      if (params.sortBy) queryParams.append("sortBy", params.sortBy);
      if (params.sortOrder) queryParams.append("sortOrder", params.sortOrder);

      const endpoint = `/community/replies/${replyId}/sub-replies${
        queryParams.toString() ? `?${queryParams.toString()}` : ""
      }`;
      const response = await apiClient.get<RepliesResponse>(endpoint);

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch sub-replies");
      }

      // Transform the response to match the expected format
      const replies = response.data.data.map((reply: any) => ({
        ...reply,
        // Map legacy properties for compatibility
        author: reply.created_by_user,
        likes_count: reply.like_count,
        is_liked: reply.has_liked || false,
      }));

      return {
        replies,
        total: response.data.pagination_data.total,
        page: response.data.pagination_data.page,
        limit: response.data.pagination_data.limit,
        totalPages: response.data.pagination_data.totalPages,
      };
    } catch (error: any) {
      console.error("Get sub-replies error:", error);
      throw new Error(error.message || "Failed to fetch sub-replies");
    }
  }

  // Like or unlike a discussion or reply
  async toggleLike(
    entityType: "DISCUSSION" | "REPLY",
    entityId: string
  ): Promise<{
    is_liked: boolean;
    like_count: number;
  }> {
    try {
      const response = await apiClient.post<LikeResponse>(
        `/community/like/${entityType}/${entityId}`,
        {}
      );

      if (!response.success || !response.data) {
        throw new Error(
          response.error || response.message || "Failed to toggle like"
        );
      }

      // Handle different response formats
      const apiResponse = response.data;

      // If response has 'liked' at top level (like action)
      if (typeof apiResponse.liked === "boolean") {
        return {
          is_liked: apiResponse.liked,
          like_count: -1, // Special value to indicate we need to calculate locally
        };
      }

      // If response has nested data (unlike action)
      if (apiResponse.data) {
        return {
          is_liked: apiResponse.data.has_liked,
          like_count: apiResponse.data.like_count || 0,
        };
      }

      // Fallback
      return {
        is_liked: false,
        like_count: 0,
      };
    } catch (error: any) {
      console.error("Toggle like error:", error);
      throw new Error(error.message || "Failed to toggle like");
    }
  }

  // Report inappropriate content
  async reportContent(
    data: ReportRequest
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post("/community/report", data);

      if (!response.success) {
        throw new Error(response.message || "Failed to report content");
      }

      return {
        success: true,
        message: response.message || "Content reported successfully",
      };
    } catch (error: any) {
      console.error("Report content error:", error);
      throw new Error(error.message || "Failed to report content");
    }
  }

  // Get all reports (admin only)
  async getReports(
    params: {
      page?: number;
      limit?: number;
      status?: string;
    } = {}
  ): Promise<any> {
    try {
      const queryParams = new URLSearchParams();

      if (params.page) queryParams.append("page", params.page.toString());
      if (params.limit) queryParams.append("limit", params.limit.toString());
      if (params.status) queryParams.append("status", params.status);

      const endpoint = `/community/reports${
        queryParams.toString() ? `?${queryParams.toString()}` : ""
      }`;
      const response = await apiClient.get(endpoint);

      if (!response.success) {
        throw new Error(response.message || "Failed to fetch reports");
      }

      return response.data;
    } catch (error: any) {
      console.error("Get reports error:", error);
      throw new Error(error.message || "Failed to fetch reports");
    }
  }

  // Archive a discussion (admin only)
  async archiveDiscussion(
    discussionId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post(
        `/community/discussions/${discussionId}/archive`,
        {}
      );

      if (!response.success) {
        throw new Error(
          response.error || response.message || "Failed to archive discussion"
        );
      }

      return {
        success: true,
        message: response.message || "Discussion archived successfully",
      };
    } catch (error: any) {
      console.error("Archive discussion error:", error);
      throw new Error(error.message || "Failed to archive discussion");
    }
  }

  // Get unread counts for forum content
  async getUnreadCounts(): Promise<UnreadCountsResponse["data"]> {
    try {
      const response = await apiClient.get<UnreadCountsResponse>(
        "/community/unread-counts"
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch unread counts");
      }

      return response.data;
    } catch (error: any) {
      console.error("Get unread counts error:", error);
      throw new Error(error.message || "Failed to fetch unread counts");
    }
  }

  // Toggle pin status for a discussion
  async togglePin(
    discussionId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post(
        "/community/discussions/toggle-pin",
        {
          discussion_id: discussionId,
        }
      );

      if (!response.success) {
        throw new Error(response.message || "Failed to toggle pin status");
      }

      return {
        success: true,
        message: response.message || "Pin status toggled successfully",
      };
    } catch (error: any) {
      console.error("Toggle pin error:", error);
      throw new Error(error.message || "Failed to toggle pin status");
    }
  }

  // Get pinned discussions for the current user
  async getPinnedDiscussions(): Promise<Discussion[]> {
    try {
      const response = await apiClient.get<DiscussionsResponse>(
        "/community/discussions/pinned"
      );

      if (!response.success || !response.data) {
        throw new Error(
          response.message || "Failed to fetch pinned discussions"
        );
      }

      return response.data.discussions;
    } catch (error: any) {
      console.error("Get pinned discussions error:", error);
      throw new Error(error.message || "Failed to fetch pinned discussions");
    }
  }

  // Check if a discussion is pinned by the current user
  async getPinStatus(discussionId: string): Promise<{ is_pinned: boolean }> {
    try {
      const response = await apiClient.get(
        `/community/discussions/${discussionId}/pin-status`
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch pin status");
      }

      return response.data;
    } catch (error: any) {
      console.error("Get pin status error:", error);
      throw new Error(error.message || "Failed to fetch pin status");
    }
  }

  // Get all school members for mention autocomplete
  async getMentions(): Promise<MentionsResponse["data"]> {
    try {
      const response = await apiClient.get<MentionsResponse>(
        "/community/mentions"
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch mentions");
      }

      // The API response has nested data structure: { data: { members: [...] } }
      return response.data.data || response.data;
    } catch (error: any) {
      console.error("Get mentions error:", error);
      throw new Error(error.message || "Failed to fetch mentions");
    }
  }

  // Get users for mention autocomplete from chat API
  async getChatUsers(): Promise<
    Array<{
      _id: string;
      first_name: string;
      last_name: string;
      email: string;
      role: string;
    }>
  > {
    try {
      const response = await apiClient.get("/api/chat/users");

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch users");
      }

      // Ensure we return an array
      return Array.isArray(response.data) ? response.data : [];
    } catch (error: any) {
      console.error("Get chat users error:", error);
      // Return empty array on error to prevent filter issues
      return [];
    }
  }

  // Export discussions to CSV format
  async exportDiscussions(
    params: {
      format?: "csv" | "excel";
      filters?: any;
    } = {}
  ): Promise<ExportResponse["data"]> {
    try {
      const response = await apiClient.post<ExportResponse>(
        "/community/discussions/export",
        params
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to export discussions");
      }

      return response.data;
    } catch (error: any) {
      console.error("Export discussions error:", error);
      throw new Error(error.message || "Failed to export discussions");
    }
  }

  // Export discussions to CSV format (direct download)
  async exportDiscussionsDirect(
    params: {
      format?: "csv" | "excel";
      filters?: any;
    } = {}
  ): Promise<ExportResponse["data"]> {
    try {
      const response = await apiClient.post<ExportResponse>(
        "/community/discussions/export-direct",
        params
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to export discussions");
      }

      return response.data;
    } catch (error: any) {
      console.error("Export discussions direct error:", error);
      throw new Error(error.message || "Failed to export discussions");
    }
  }

  // Export discussions to CSV format (base64 encoded)
  async exportDiscussionsBase64(
    params: {
      format?: "csv" | "excel";
      filters?: any;
    } = {}
  ): Promise<ExportResponse["data"]> {
    try {
      const response = await apiClient.post<ExportResponse>(
        "/community/discussions/export-base64",
        params
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to export discussions");
      }

      return response.data;
    } catch (error: any) {
      console.error("Export discussions base64 error:", error);
      throw new Error(error.message || "Failed to export discussions");
    }
  }

  // Download exported CSV file
  async downloadExport(filename: string): Promise<Blob> {
    try {
      const response = await fetch(
        `${apiClient["baseUrl"]}/community/download/${filename}`,
        {
          headers: {
            Authorization: `Bearer ${this.getToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to download file");
      }

      return await response.blob();
    } catch (error: any) {
      console.error("Download export error:", error);
      throw new Error(error.message || "Failed to download file");
    }
  }

  async uploadForumAttachment(file: File): Promise<string> {
    try {
      // Clean file name - replace invalid characters with hyphens
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");

      // Step 1: Get upload URL
      const urlResult = await apiClient.post("/upload/forum-attachment-url", {
        fileName: encodeURIComponent(cleanFileName),
        mimeType: file.type,
      });

      if (!urlResult.success) {
        throw new Error("Failed to get upload URL");
      }

      // Step 2: Upload file to profile image endpoint
      const fileContent = await file;
      const token = this.getToken();
      const contentType = file.type;
      const response = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_BASE_URL ||
          "https://api.ai-professor.websitetestingbox.com"
        }/api/upload/forum-attachment?filename=${encodeURIComponent(
          cleanFileName
        )}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": contentType,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: fileContent,
        }
      );

      if (!response.ok) {
        throw new Error("Failed to upload profile image");
      }
      const result = await response.json();
      return result.key || result.path || "";
    } catch (error: any) {
      throw new Error(error.message || "Failed to upload attachment");
    }
  }

  // Get attachments for a discussion
  async getDiscussionAttachments(discussionId: string): Promise<Attachment[]> {
    try {
      const response = await apiClient.get(
        `/community/discussions/${discussionId}/attachments`
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch attachments");
      }

      return response.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to fetch attachments");
    }
  }

  // Get attachments for a reply
  async getReplyAttachments(replyId: string): Promise<Attachment[]> {
    try {
      const response = await apiClient.get(
        `/community/replies/${replyId}/attachments`
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || "Failed to fetch attachments");
      }

      return response.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to fetch attachments");
    }
  }

  // Delete a forum attachment
  async deleteAttachment(
    attachmentId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.delete(
        `/community/attachments/${attachmentId}`
      );

      if (!response.success) {
        throw new Error(response.error || response.message);
      }

      return {
        success: true,
        message: response.message || "Attachment deleted successfully",
      };
    } catch (error: any) {
      throw new Error(error.message || "Failed to delete attachment");
    }
  }

  async updateDiscussion(
    discussionId: string,
    data: UpdateDiscussionRequest
  ): Promise<Discussion> {
    try {
      const response = await apiClient.patch<DiscussionResponse>(
        `/community/discussions/${discussionId}`,
        data
      );

      if (!response.success || !response.data) {
        throw new Error(response.error || response.message);
      }

      return response.data.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to update discussion");
    }
  }

  // Alternative method using PUT for backward compatibility
  async updateDiscussionWithPut(
    discussionId: string,
    data: UpdateDiscussionRequest
  ): Promise<Discussion> {
    try {
      const response = await apiClient.put<DiscussionResponse>(
        `/community/discussions/${discussionId}`,
        data
      );

      if (!response.success || !response.data) {
        throw new Error(response.error || response.message);
      }

      return response.data.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to update discussion");
    }
  }

  async deleteDiscussion(
    discussionId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.delete(
        `/community/discussions/${discussionId}`
      );

      if (!response.success) {
        throw new Error(response.error || response.message);
      }

      return {
        success: true,
        message: response.message || "Discussion deleted successfully",
      };
    } catch (error: any) {
      throw new Error(error.message || "Failed to delete discussion");
    }
  }

  async updateReply(replyId: string, data: UpdateReplyRequest): Promise<Reply> {
    try {
      const response = await apiClient.patch<ReplyResponse>(
        `/community/replies/${replyId}`,
        data
      );

      if (!response.success || !response.data) {
        throw new Error(response.error || response.message);
      }

      return response.data.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to update reply");
    }
  }

  // Alternative method using PUT for backward compatibility
  async updateReplyWithPut(
    replyId: string,
    data: UpdateReplyRequest
  ): Promise<Reply> {
    try {
      const response = await apiClient.put<ReplyResponse>(
        `/community/replies/${replyId}`,
        data
      );

      if (!response.success || !response.data) {
        throw new Error(response.error || response.message);
      }

      return response.data.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to update reply");
    }
  }

  async deleteReply(
    replyId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.delete(`/community/replies/${replyId}`);

      if (!response.success) {
        throw new Error(response.error || response.message);
      }

      return {
        success: true,
        message: response.message || "Reply deleted successfully",
      };
    } catch (error: any) {
      throw new Error(error.message || "Failed to delete reply");
    }
  }

  // Helper method to get token
  private getToken(): string | null {
    return localStorage.getItem("token") || sessionStorage.getItem("token");
  }
}

// Export singleton instance
export const communityService = new CommunityService();
export default communityService;
