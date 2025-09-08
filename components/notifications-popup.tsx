"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, X } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { notificationService } from "@/services/notification.service";
import { useTranslation } from "react-i18next";
import {
  useNotificationActions,
  getNotificationIcon,
  getTypeColor,
  formatTimestamp,
  type Notification,
} from "@/lib/notification-utils";

export function NotificationsPopup() {
  const router = useRouter();
  const params = useParams();
  const locale = (params.locale as string) || "en";
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const popupRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const {
    markAsRead,
    markAllAsRead,
    deleteNotification,
    handleNotificationClick,
  } = useNotificationActions();

  // Fetch unread count every 30 seconds
  useEffect(() => {
    const fetchUnreadCount = () => {
      notificationService
        .getUnreadCount()
        .then((count) => setUnreadCount(count))
        .catch((error) =>
          console.error("Failed to fetch unread count:", error)
        );
    };

    // Initial fetch
    fetchUnreadCount();

    // Set up interval for every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  // Close popup when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await notificationService.getNotifications();
      console.log("notifications", data);

      setNotifications(data.data);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    await markAsRead(notificationId, setNotifications);
    // Update unread count after marking as read (non-blocking)
    notificationService
      .getUnreadCount()
      .then((count) => setUnreadCount(count))
      .catch((error) => console.error("Failed to update unread count:", error));
  };

  const handleMarkAllAsRead = async () => {
    const success = await markAllAsRead(setNotifications);
    if (success) {
      setUnreadCount(0);
    }
  };

  const handleNotificationClickLocal = async (notification: Notification) => {
    await handleNotificationClick(notification, setNotifications);
    // Close the popup after handling the notification click
    setIsOpen(false);
  };

  const handleDeleteNotification = async (notificationId: string) => {
    await deleteNotification(notificationId, setNotifications);
    // Update unread count after deletion (non-blocking)
    notificationService
      .getUnreadCount()
      .then((count) => setUnreadCount(count))
      .catch((error) => console.error("Failed to update unread count:", error));
  };

  const getIconComponent = (type: string) => {
    const IconComponent = getNotificationIcon(type);
    return <IconComponent className="h-4 w-4" />;
  };

  const getLocalizedText = (text: string | { en: string; fr: string }) => {
    if (typeof text === "string") {
      return text;
    }
    return text[locale as keyof typeof text] || text.en || "";
  };

  return (
    <div ref={popupRef} className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <Card className="absolute top-full right-[-50px] sm:left-auto sm:right-0 mt-2 w-64 sm:w-72 md:w-80 lg:w-96 xl:w-[28rem] z-50 shadow-lg max-h-[80vh] sm:max-h-96 max-w-[calc(100vw-2rem)] min-w-0">
          <CardHeader className="pb-2 sm:pb-3 px-2 sm:px-4 md:px-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm sm:text-base md:text-lg lg:text-xl">
                {t("navigation.notifications")}
              </CardTitle>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleMarkAllAsRead}
                    className="text-xs h-6 px-1 sm:px-2"
                  >
                    <span>{t("notifications.mark_all_read")}</span>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsOpen(false);
                    router.push(`/${locale}/notifications`);
                  }}
                  className="text-xs h-6 px-1 sm:px-2"
                >
                  <span>{t("notifications.view_all")}</span>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-48 sm:h-64 md:h-80">
              {loading ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  {t("notifications.loading")}
                </div>
              ) : notifications.length > 0 ? (
                <div className="space-y-1">
                  {notifications.map((notification, index) => (
                    <div key={notification._id}>
                      <div
                        className={`p-2 sm:p-3 md:p-4 hover:bg-muted/50 cursor-pointer ${
                          notification.status === "UNREAD"
                            ? "bg-blue-50/50 border-l-4 border-l-red-500"
                            : ""
                        }`}
                        onClick={() =>
                          handleNotificationClickLocal(notification)
                        }
                      >
                        <div className="flex items-start gap-1.5 sm:gap-2 md:gap-3 w-full">
                          <div
                            className={`mt-0.5 flex-shrink-0 ${getTypeColor(
                              notification.type
                            )}`}
                          >
                            {getIconComponent(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0 w-full">
                            <div className="flex items-start justify-between gap-1 w-full">
                              <div className="flex-1 min-w-0 overflow-hidden w-full">
                                <p className="font-medium text-sm line-clamp-1 break-words w-full">
                                  {getLocalizedText(notification.title)}
                                </p>
                                <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2 break-words w-full">
                                  {getLocalizedText(notification.message)}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5 break-words w-full">
                                  {formatTimestamp(notification.created_at, t)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      {index < notifications.length - 1 && <Separator />}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>{t("notifications.no_notifications")}</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
