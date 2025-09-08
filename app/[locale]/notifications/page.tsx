"use client"

import { useState, useEffect } from "react"
import { Bell, X, AlertCircle, MessageSquare, BookOpen, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { notificationService } from "@/services/notification.service"
import {
  useNotificationActions,
  getNotificationIcon,
  getTypeColor,
  formatTimestamp,
  type Notification
} from "@/lib/notification-utils"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { useTranslation } from "react-i18next"
import { useParams } from "next/navigation"

export default function NotificationsPage() {
  const { t } = useTranslation()
  const params = useParams()
  const locale = params.locale as string
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  })

  const { markAsRead, markAllAsRead, handleNotificationClick } = useNotificationActions()

  // Fetch unread count
  useEffect(() => {
    const fetchUnreadCount = () => {
      notificationService.getUnreadCount()
        .then(count => setUnreadCount(count))
        .catch(error => console.error("Failed to fetch unread count:", error))
    }

    fetchUnreadCount()
  }, [])

  // Fetch notifications
  useEffect(() => {
    fetchNotifications()
  }, [pagination.page])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const data = await notificationService.getNotifications(pagination.page, pagination.limit)
      setNotifications(data.data)
      setPagination(prev => ({
        ...prev,
        total: data.pagination_data.total,
        totalPages: data.pagination_data.totalPages,
        hasNext: data.pagination_data.hasNext,
        hasPrev: data.pagination_data.hasPrev,
      }))
    } catch (error) {
      console.error("Failed to fetch notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }))
  }

  const handleMarkAllAsRead = async () => {
    const success = await markAllAsRead(setNotifications)
    if (success) {
      setUnreadCount(0)
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    await markAsRead(notificationId, setNotifications)
    // Update unread count
    notificationService.getUnreadCount()
      .then(count => setUnreadCount(count))
      .catch(error => console.error("Failed to update unread count:", error))
  }



  const handleNotificationClickLocal = async (notification: Notification) => {
    await handleNotificationClick(notification, setNotifications)
  }

  const getIconComponent = (type: string) => {
    const IconComponent = getNotificationIcon(type)
    return <IconComponent className="h-4 w-4" />
  }

  const getLocalizedText = (text: string | { en: string; fr: string }) => {
    if (typeof text === 'string') {
      return text
    }
    return text[locale as keyof typeof text] || text.en || ''
  }

    return (
    <div className="min-h-screen bg-white">
      <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-0">
            <div>
                             <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                 <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                 {t('notifications.page_title')}
               </h1>
               <p className="text-sm sm:text-base text-gray-600">
                 {unreadCount > 0
                   ? t('notifications.unread_count', { count: unreadCount, plural: unreadCount !== 1 ? 's' : '' })
                   : t('notifications.all_caught_up')
                 }
               </p>
            </div>
                         {unreadCount > 0 && (
               <Button onClick={handleMarkAllAsRead} variant="outline" className="flex items-center gap-2 w-full sm:w-auto">
                 <Check className="h-4 w-4" />
                 <span className="hidden sm:inline">{t('notifications.mark_all_as_read')}</span>
                 <span className="sm:hidden">{t('notifications.mark_all_read_mobile')}</span>
               </Button>
             )}
          </div>
        </div>

                 {loading ? (
           <div className="flex items-center justify-center py-12">
             <div className="text-center">
               <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
               <p className="text-muted-foreground">{t('notifications.loading_notifications')}</p>
             </div>
           </div>
        ) : notifications.length > 0 ? (
          <div className="space-y-4">
            {notifications.map((notification, index) => (
                             <Card
                 key={notification._id}
                 className={`transition-all duration-200 hover:shadow-md cursor-pointer ${notification.status === "UNREAD" ? "border-l-4 border-l-blue-500 bg-blue-50/30" : ""}`}
                 onClick={() => handleNotificationClickLocal(notification)}
               >
                 <CardContent className="p-4 sm:p-6">
                   <div className="flex items-start gap-3 sm:gap-4">
                     <div className={`mt-1 flex-shrink-0 ${getTypeColor(notification.type)}`}>
                       {getIconComponent(notification.type)}
                     </div>
                     <div className="flex-1 min-w-0">
                       <div className="flex items-start justify-between gap-2 sm:gap-4">
                         <div className="flex-1 min-w-0">
                           <div className="flex items-center gap-2 mb-2">
                             <h3 className="font-semibold text-sm sm:text-base line-clamp-1">{getLocalizedText(notification.title)}</h3>
                             {notification.status === "UNREAD" && (
                               <Badge variant="secondary" className="text-xs flex-shrink-0">
                                 {t('notifications.new')}
                               </Badge>
                             )}
                           </div>
                           <p className="text-sm text-muted-foreground mb-2 sm:mb-3 line-clamp-2">{getLocalizedText(notification.message)}</p>
                                                       <p className="text-xs sm:text-sm text-muted-foreground">
                              {formatTimestamp(notification.created_at, t)}
                            </p>
                         </div>
                         <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                           {notification.status === "UNREAD" && (
                                                            <Button
                                 variant="ghost"
                                 size="sm"
                                 onClick={(e) => {
                                   e.stopPropagation()
                                   handleMarkAsRead(notification._id)
                                 }}
                                 className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                                 title={t('notifications.mark_as_read')}
                               >
                               <Check className="h-3 w-3 sm:h-4 sm:w-4" />
                             </Button>
                           )}
                         </div>
                       </div>
                     </div>
                   </div>
                 </CardContent>
               </Card>
            ))}
          </div>
        ) : (
                     <Card className="text-center py-12">
             <CardContent>
               <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
               <h3 className="text-lg font-semibold mb-2">{t('notifications.no_notifications_title')}</h3>
               <p className="text-muted-foreground">{t('notifications.no_notifications_description')}</p>
             </CardContent>
           </Card>
        )}

        {/* Pagination */}
        {!loading && notifications.length > 0 && pagination.totalPages > 1 && (
          <div className="mt-6 sm:mt-8">
            <Pagination>
              <PaginationContent className="flex-wrap">
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => handlePageChange(pagination.page - 1)}
                    className={!pagination.hasPrev ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(3, pagination.totalPages) }, (_, i) => {
                  const pageNum = i + 1
                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        onClick={() => handlePageChange(pageNum)}
                        isActive={pageNum === pagination.page}
                        className={pageNum === pagination.page ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  )
                })}

                {pagination.totalPages > 3 && (
                  <>
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink
                        onClick={() => handlePageChange(pagination.totalPages)}
                        isActive={pagination.totalPages === pagination.page}
                        className={pagination.totalPages === pagination.page ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      >
                        {pagination.totalPages}
                      </PaginationLink>
                    </PaginationItem>
                  </>
                )}

                <PaginationItem>
                  <PaginationNext
                    onClick={() => handlePageChange(pagination.page + 1)}
                    className={!pagination.hasNext ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </div>
  )
}
