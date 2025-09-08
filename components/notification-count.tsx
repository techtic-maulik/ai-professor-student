'use client'

import { useState, useEffect } from 'react'
import { notificationService } from '@/services/notification.service'

export default function NotificationCount() {
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const count = await notificationService.getUnreadCount()
        setUnreadCount(count)
        setError(null)
      } catch (err: any) {
        console.error('Failed to fetch unread count:', err)
        setError(err.message)
      }
    }

    // Fetch immediately
    fetchUnreadCount()

    // Set up interval to fetch every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000)

    // Cleanup interval on unmount
    return () => clearInterval(interval)
  }, [])

  if (error) {
    return null // Don't show anything if there's an error
  }

  if (unreadCount === 0) {
    return null // Don't show badge if count is 0
  }

  return (
    <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
      {unreadCount > 99 ? '99+' : unreadCount}
    </div>
  )
}
