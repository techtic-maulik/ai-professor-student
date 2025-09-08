"use client"

import { useState, useEffect, useRef } from "react"
import { User, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

import { getAvatarUrl } from "@/lib/avatar-utils"
import { listenToProfileUpdates } from "@/lib/event-utils"
import { useRouter, useParams } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { useTranslation } from 'react-i18next'
import { authService } from "@/services/auth.service"

interface UserProfile {
  _id: string
  firstName: string
  lastName: string
  email: string
  profile_pic?: string
  role: {
    id: string
    name: string
  }
}

export function UserProfileDropdown() {
  const [isOpen, setIsOpen] = useState(false)
  const [user, setUser] = useState<UserProfile | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string || 'en'
  const { logout } = useAuth()
  const { t } = useTranslation()

  // Function to load user data from localStorage
  const loadUserFromLocalStorage = () => {
    const parsedUser = authService.getCurrentUser()
    if (parsedUser) {
      setUser({
        _id: parsedUser._id || parsedUser.id,
        firstName: parsedUser.first_name || parsedUser.firstName || "",
        lastName: parsedUser.last_name || parsedUser.lastName || "",
        email: parsedUser.email || "",
        profile_pic: parsedUser.profile_pic || parsedUser.profile_image || "",
        role: parsedUser.role || { id: "", name: "STUDENT" },
      })
    }
  }

  useEffect(() => {
    // Load user data from localStorage on component mount
    loadUserFromLocalStorage()

    // Listen for profile update events
    const cleanup = listenToProfileUpdates((event) => {
      console.log('Profile update event received:', event.detail)
      // Reload user data from localStorage when profile is updated
      loadUserFromLocalStorage()
    })

    // Cleanup event listener on component unmount
    return cleanup
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      logout()
      router.push(`/${locale}/login`)
    } catch (error) {
      console.error("Logout failed:", error)
      // Force logout even if API call fails
      localStorage.removeItem("user")
      localStorage.removeItem("token")
      localStorage.removeItem("rememberMe")
      localStorage.removeItem("tokenExpiry")
      router.push(`/${locale}/login`)
    }
  }

  const handleAccountClick = () => {
    setIsOpen(false)
    router.push(`/${locale}/account`)
  }

  if (!user) {
    return (
      <Button variant="ghost" size="sm" className="p-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback>U</AvatarFallback>
        </Avatar>
      </Button>
    )
  }

  return (
    <div ref={dropdownRef} className="relative">
      <Button variant="ghost" size="sm" onClick={() => setIsOpen(!isOpen)} className="p-2">
        <Avatar className="h-8 w-8">
          <AvatarImage
            src={
              user.profile_pic
                ? process.env.NEXT_PUBLIC_NODE_ENV === "production"? user.profile_pic : `${process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ai-professor.websitetestingbox.com"}/${user.profile_pic}`
                : getAvatarUrl(user.firstName, user.lastName) || "/placeholder.svg"
            }
          />
          <AvatarFallback className="bg-primary text-primary-foreground">
            {user.firstName?.[0]}
            {user.lastName?.[0]}
          </AvatarFallback>
        </Avatar>
      </Button>

      {isOpen && (
        <Card className="absolute top-full right-0 mt-2 w-64 z-50 shadow-lg">
          <CardContent className="p-0">
            <div className="p-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage
                    src={
                      user.profile_pic
                        ? process.env.NEXT_PUBLIC_NODE_ENV === "production"? user.profile_pic : `${process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ai-professor.websitetestingbox.com"}/${user.profile_pic}`
                        : getAvatarUrl(user.firstName, user.lastName) || "/placeholder.svg"
                    }
                  />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {user.firstName?.[0]}
                    {user.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                  <p className="text-xs text-muted-foreground">{user.role.name}</p>
                </div>
              </div>
            </div>

            <Separator />

            <div className="p-2">
              <Button variant="ghost" size="sm" onClick={handleAccountClick} className="w-full justify-start">
                <User className="h-4 w-4 mr-2" />
                {t('navigation.my_account')}
              </Button>

              <Separator className="my-2" />

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                {t('navigation.logout')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
