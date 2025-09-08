import { notificationService } from "@/services/notification.service";
import { useRouter, useParams } from "next/navigation";

export interface Notification {
  _id: string;
  recipient_type: string;
  recipient_id: string;
  title: string | { en: string; fr: string };
  message: string | { en: string; fr: string };
  type: string;
  status: "READ" | "UNREAD";
  metadata?: {
    module_id?: string;
    module_title?: string;
    chapter_id?: string;
    ai_feedback_id?: string;
    reviewer_id?: string;
    reviewer_role?: string;
    rating?: number;
    review_id?: string;
    discussion_id?: string;
    entity_id?: string;
  };
  read_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  __v: number;
}

export const useNotificationActions = () => {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  const markAsRead = async (
    notificationId: string,
    setNotifications?: (
      updater: (prev: Notification[]) => Notification[]
    ) => void
  ) => {
    try {
      await notificationService.markAsRead(notificationId);
      if (setNotifications) {
        setNotifications((prev) =>
          prev.map((n) =>
            n._id === notificationId ? { ...n, status: "READ" } : n
          )
        );
      }
      return true;
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      return false;
    }
  };

  const markAllAsRead = async (
    setNotifications?: (
      updater: (prev: Notification[]) => Notification[]
    ) => void
  ) => {
    try {
      await notificationService.markAllAsRead();
      if (setNotifications) {
        setNotifications((prev) => prev.map((n) => ({ ...n, status: "READ" })));
      }
      return true;
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      return false;
    }
  };

  const deleteNotification = async (
    notificationId: string,
    setNotifications?: (
      updater: (prev: Notification[]) => Notification[]
    ) => void
  ) => {
    try {
      await notificationService.deleteNotification(notificationId);
      if (setNotifications) {
        setNotifications((prev) =>
          prev.filter((n) => n._id !== notificationId)
        );
      }
      return true;
    } catch (error) {
      console.error("Failed to delete notification:", error);
      return false;
    }
  };

  const handleNotificationClick = async (
    notification: Notification,
    setNotifications?: (
      updater: (prev: Notification[]) => Notification[]
    ) => void
  ) => {
    try {
      // Only mark as read if notification is unread
      if (notification.status === "UNREAD") {
        await markAsRead(notification._id, setNotifications);
      }

      // Check type and redirect based on notification type
      if (
        notification.type === "MODULE_PUBLISHED" &&
        notification.metadata?.module_id
      ) {
        // Redirect to module detail page
        router.push(`/${locale}/modules/${notification.metadata.module_id}`);
      } else if (
        notification.type === "LEARNING_LOG_REVIEWED" &&
        notification.metadata?.ai_feedback_id
      ) {
        // Redirect to discussions
        router.push(
          `/${locale}/learning-log/${notification.metadata.ai_feedback_id}`
        );
      } else if (
        notification.type === "QUIZ_ADDED_TO_COMPLETED_CHAPTER" &&
        notification.metadata?.module_id &&
        notification.metadata?.chapter_id
      ) {
        // Redirect to the chapter quiz page
        router.push(
          `/${locale}/modules/${notification.metadata.module_id}/chapters/${notification.metadata.chapter_id}/quiz`
        );
      } else if (
        notification.type === "FORUM_LIKE" &&
        notification.metadata?.entity_id
      ) {
        // Redirect to discussions
        router.push(`/${locale}/community/${notification.metadata.entity_id}`);
      } else if (
        (notification.type === "FORUM_NEW_SUB_REPLY" ||
          notification.type === "FORUM_NEW_DISCUSSION" ||
          notification.type === "FORUM_NEW_REPLY" ||
          notification.type === "FORUM_MENTION") &&
        notification.metadata?.discussion_id
      ) {
        // Redirect to discussions
        router.push(
          `/${locale}/community/${notification.metadata.discussion_id}`
        );
      } else if (notification.type === "ASSIGNMENT_CREATED") {
        // Redirect to assignments
        router.push("/assignments");
      } else {
        // Default redirect or stay on current page
        console.log(
          "No specific redirect for notification type:",
          notification.type
        );
      }
    } catch (error) {
      console.error("Error handling notification click:", error);
    }
  };

  return {
    markAsRead,
    markAllAsRead,
    deleteNotification,
    handleNotificationClick,
  };
};

export const getNotificationIcon = (type: string) => {
  const {
    Bell,
    AlertCircle,
    MessageSquare,
    BookOpen,
  } = require("lucide-react");

  switch (type) {
    case "MODULE_PUBLISHED":
      return BookOpen;
    case "DISCUSSION_CREATED":
      return MessageSquare;
    case "ASSIGNMENT_CREATED":
      return AlertCircle;
    default:
      return Bell;
  }
};

export const getTypeColor = (type: string) => {
  switch (type) {
    case "MODULE_PUBLISHED":
      return "text-green-600";
    case "DISCUSSION_CREATED":
      return "text-blue-600";
    case "ASSIGNMENT_CREATED":
      return "text-orange-600";
    default:
      return "text-gray-600";
  }
};

export const formatTimestamp = (timestamp: string, t?: any) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInMinutes = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60)
  );

  // Fallback function if no translation is provided
  const t_ =
    t ||
    ((key: string, params?: any) => {
      const fallbacks: { [key: string]: string } = {
        "notifications.just_now": "Just now",
        "notifications.minutes_ago": `${params?.minutes}m ago`,
        "notifications.hours_ago": `${params?.hours}h ago`,
        "notifications.days_ago": `${params?.days}d ago`,
      };
      return fallbacks[key] || key;
    });

  if (diffInMinutes < 1) return t_("notifications.just_now");
  if (diffInMinutes < 60)
    return t_("notifications.minutes_ago", { minutes: diffInMinutes });
  if (diffInMinutes < 1440)
    return t_("notifications.hours_ago", {
      hours: Math.floor(diffInMinutes / 60),
    });
  return t_("notifications.days_ago", {
    days: Math.floor(diffInMinutes / 1440),
  });
};
