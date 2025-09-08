"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Layout } from "@/components/layout"
import { Loader2 } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

interface RouteGuardProps {
  children: React.ReactNode
}

export function RouteGuard({ children }: RouteGuardProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()

  // Public routes that don't require authentication
  const publicRoutes = ["/login", "/forgot-password", "/reset-password"]
  const isPublicRoute = publicRoutes.some(route => pathname.endsWith(route))

  useEffect(() => {
    // Wait for auth context to finish loading
    if (authLoading) {
      console.log("Route guard: Auth still loading...")
      return
    }

    const checkAuth = () => {
      const isAuth = !!user
      console.log("Route guard check:", { isAuth, isPublicRoute, pathname, user })

      // Redirect logic
      if (!isAuth && !isPublicRoute) {
        console.log("Route guard: Redirecting to login")
        // Get current locale from pathname
        const locale = pathname.split('/')[1] || 'fr'
        router.push(`/${locale}/login`)
      } else if (isAuth && isPublicRoute) {
        console.log("Route guard: Redirecting to dashboard")
        // Get current locale from pathname
        const locale = pathname.split('/')[1] || 'fr'
        router.push(`/${locale}/dashboard`)
      }
    }

    checkAuth()
  }, [pathname, router, isPublicRoute, user, authLoading])

  // Show loading spinner while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // For public routes, render children directly
  if (isPublicRoute) {
    return <>{children}</>
  }

  // For protected routes, wrap with Layout if authenticated
  if (user) {
    return <Layout>{children}</Layout>
  }

  // This shouldn't be reached due to redirect, but just in case
  return null
}
