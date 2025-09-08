"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Home, BookOpen, Users, Target, User, LogOut, Menu, Bell, Brain } from "lucide-react"
import { authService } from "@/services/auth.service"

interface NavigationItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: number
  description?: string
}

const getNavigationItems = (locale: string): NavigationItem[] => [
  {
    name: "Dashboard",
    href: `/${locale}/dashboard`,
    icon: Home,
    description: "Overview and progress",
  },
  {
    name: "Modules",
    href: `/${locale}/modules`,
    icon: BookOpen,
    description: "Learning modules and content",
  },
  {
    name: "Community",
    href: `/${locale}/community`,
    icon: Users,
    badge: 5,
    description: "Forum, discussions, meetings, and archive",
  },
  {
    name: "Learning Log",
    href: `/${locale}/learning-log`,
    icon: Target,
    badge: 3,
    description: "Track your progress and goals",
  },
]

export function Navigation() {
  const pathname = usePathname()
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string || 'en'
  const [user, setUser] = useState<any>(null)
  const [notifications, setNotifications] = useState(6)

  useEffect(() => {
    const parsedUser = authService.getCurrentUser()
    if (parsedUser) {
      setUser(parsedUser)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem("user")
    router.push(`/${locale}/login`)
  }

  const isActive = (href: string) => {
    if (href === `/${locale}/dashboard`) {
      return pathname === `/${locale}/dashboard`
    }
    return pathname.startsWith(href)
  }

  const MobileNavigation = () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="md:hidden">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64">
        <div className="flex flex-col h-full">
          <div className="flex items-center space-x-2 px-2 py-4">
            <Brain className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold">Student Portal</span>
          </div>
          <nav className="flex-1 space-y-1 px-2">
            {getNavigationItems(locale).map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(item.href) ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.name}</span>
                {item.badge && item.badge > 0 && (
                  <Badge
                    variant="destructive"
                    className="ml-auto min-w-[20px] h-5 flex items-center justify-center text-xs"
                  >
                    {item.badge}
                  </Badge>
                )}
              </Link>
            ))}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  )

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container flex h-16 items-center justify-between px-4">
        {/* Logo and Mobile Menu */}
        <div className="flex items-center space-x-4">
          <MobileNavigation />
          <Link href={`/${locale}/dashboard`} className="flex items-center space-x-2">
            <Brain className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold hidden sm:block">Student Portal</span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-1">
          {getNavigationItems(locale).map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`relative flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive(item.href) ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.name}</span>
              {item.badge && item.badge > 0 && (
                <Badge variant="destructive" className="ml-1 min-w-[20px] h-5 flex items-center justify-center text-xs">
                  {item.badge}
                </Badge>
              )}
            </Link>
          ))}
        </nav>

        {/* User Menu */}
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="sm" className="relative">
            <Bell className="h-5 w-5" />
            {notifications > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 min-w-[20px] h-5 rounded-full p-0 text-xs flex items-center justify-center"
              >
                {notifications > 99 ? "99+" : notifications}
              </Badge>
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.avatar || "/placeholder.svg"} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-600 to-purple-600 text-white">
                    {user?.name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <div className="flex items-center justify-start gap-2 p-2">
                <div className="flex flex-col space-y-1 leading-none">
                  <p className="font-medium">{user?.name || "Student"}</p>
                  <p className="w-[200px] truncate text-sm text-muted-foreground">
                    {user?.email || "student@example.com"}
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/${locale}/account`} className="flex items-center">
                  <User className="mr-2 h-4 w-4" />
                  <span>My Account</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/${locale}/learning-log`} className="flex items-center">
                  <Target className="mr-2 h-4 w-4" />
                  <span>Learning Log</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
