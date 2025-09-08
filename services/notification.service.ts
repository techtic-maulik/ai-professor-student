import { apiClient } from "@/lib/api"

interface Notification {
  _id: string
  recipient_type: string
  recipient_id: string
  title: string | { en: string; fr: string }
  message: string | { en: string; fr: string }
  type: string
  status: 'READ' | 'UNREAD'
  metadata?: {
    module_id?: string
    module_title?: string
    ai_feedback_id?: string
    reviewer_id?: string
    reviewer_role?: string
    rating?: number
    review_id?: string
    [key: string]: any
  }
  read_at: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
  __v: number
}

interface NotificationsResponse {
  message: string
  data: Notification[]
  pagination_data: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

class NotificationService {
  async getNotifications(page: number = 1, limit: number = 10): Promise<NotificationsResponse> {
    try {
      const response = await apiClient.get(`/notifications?page=${page}&limit=${limit}`)

      if (response.data) {
        return response.data
      }

      throw new Error('Invalid response structure')
    } catch (error: any) {
      console.error('Get notifications error:', error)

      if (error.response?.data) {
        const errorData = error.response.data
        throw new Error(errorData.message || 'Failed to fetch notifications')
      }

      throw new Error('An unexpected error occurred')
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      await apiClient.patch(`/notifications/${notificationId}/read`)
    } catch (error: any) {
      console.error('Mark as read error:', error)
      throw new Error('Failed to mark notification as read')
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      await apiClient.patch('/notifications/mark-all-read')
    } catch (error: any) {
      console.error('Mark all as read error:', error)
      throw new Error('Failed to mark all notifications as read')
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await apiClient.delete(`/notifications/${notificationId}`)
    } catch (error: any) {
      console.error('Delete notification error:', error)
      throw new Error('Failed to delete notification')
    }
  }

  async getUnreadCount(): Promise<number> {
    const maxRetries = 2
    let lastError: any = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Add timeout to prevent hanging - increased to 15 seconds
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Request timeout')), 15000)
        })

        const responsePromise = apiClient.get('/notifications/unread-count')

        const response = await Promise.race([responsePromise, timeoutPromise])

        if (response.data && response.data.data) {
          return response.data.data.unread_count
        }

        // Fallback: if response structure is different, try to extract count
        if (response.data && typeof response.data.unread_count === 'number') {
          return response.data.unread_count
        }

        // If no valid response, return 0 as fallback
        console.warn('Invalid response structure for unread count, returning 0')
        return 0
      } catch (error: any) {
        lastError = error
        console.error(`Get unread count error (attempt ${attempt}):`, error)

        // If it's a timeout error and we have more attempts, continue
        if (error.message === 'Request timeout' && attempt < maxRetries) {
          console.warn(`Notification unread count request timed out (attempt ${attempt}), retrying...`)
          continue
        }

        // If it's a timeout error on final attempt, return 0
        if (error.message === 'Request timeout') {
          console.warn('Notification unread count request timed out on final attempt, returning 0')
          return 0
        }

        // For other errors, break and return 0
        break
      }
    }

    // If we get here, all attempts failed
    if (lastError?.response?.data) {
      const errorData = lastError.response.data
      console.error('API error for unread count:', errorData.message || 'Failed to fetch unread count')
    } else {
      console.error('Unexpected error in getUnreadCount:', lastError)
    }

    return 0
  }
}

export const notificationService = new NotificationService()
export type { Notification, NotificationsResponse }
