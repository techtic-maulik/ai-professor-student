"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import * as React from "react"
import { useState, useEffect } from "react"
import { AppSidebar } from "./app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Breadcrumb } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Home } from "lucide-react"
import { usePathname, useParams } from "next/navigation"
import { useTranslation } from "react-i18next"
import { SearchBar } from "@/components/search-bar"
import { UserProfileDropdown } from "@/components/user-profile-dropdown"
import { NotificationsPopup } from "@/components/notifications-popup"

interface LayoutProps {
  children: React.ReactNode
}

const getBreadcrumbs = (pathname: string, locale: string, t: (key: string) => string) => {
  // Remove locale from pathname for processing
  const pathWithoutLocale = pathname.replace(`/${locale}`, '')
  const segments = pathWithoutLocale.split("/").filter(Boolean)
  const breadcrumbs = []

  breadcrumbs.push({ label: "", href: `/${locale}/dashboard`, icon: <Home className="w-4 h-4" /> })

  if (segments.length > 0) {
    switch (segments[0]) {
      case "modules":
        breadcrumbs.push({ label: t('breadcrumb.modules'), href: `/${locale}/modules` })
        if (segments[1]) {
          // Get module name from localStorage if available
          let moduleName = t('breadcrumb.module_details')
          try {
            const stored = localStorage.getItem('currentModule')
            if (stored) {
              const moduleData = JSON.parse(stored)
              if (moduleData.title) {
                moduleName = moduleData.title
              }
            }
          } catch (error) {
            console.error('Error reading from localStorage:', error)
          }
          breadcrumbs.push({ label: moduleName, href: `/${locale}/modules/${segments[1]}` })

          // Handle AI practice pages
          if (segments[2] === "ai-practice") {
            breadcrumbs.push({ label: t('breadcrumb.ai_practice'), href: `/${locale}/modules/${segments[1]}/ai-practice` })
          }

          // Handle module quiz pages
          if (segments[2] === "quiz") {
            breadcrumbs.push({ label: t('breadcrumb.module_quiz'), href: `/${locale}/modules/${segments[1]}/quiz` })
          }

          // Handle chapter detail pages
          if (segments[2] === "chapters" && segments[3]) {
            if (segments[3] !== 'chapter') {
              let chapterName = t('breadcrumb.chapter_details')
              try {
                const stored = localStorage.getItem('currentChapter')
                if (stored) {
                  const chapterData = JSON.parse(stored)
                  if (chapterData.title) {
                    chapterName = chapterData.title
                  }
                }
              } catch (error) {
                console.error('Error reading chapter from localStorage:', error)
              }
              breadcrumbs.push({ label: chapterName, href: `/${locale}/modules/${segments[1]}/chapters/${segments[3]}` })
            }

            // Handle quiz pages
            if (segments[4] === "quiz") {
              breadcrumbs.push({ label: t('breadcrumb.quiz'), href: `/${locale}/modules/${segments[1]}/chapters/${segments[3]}/quiz` })
            }
          }
        }
        break
      case "community":
        breadcrumbs.push({ label: t('breadcrumb.community'), href: `/${locale}/community` })
        break
      case "discussions":
        breadcrumbs.push({ label: t('breadcrumb.community'), href: `/${locale}/community` })
        breadcrumbs.push({ label: t('breadcrumb.discussions'), href: `/${locale}/discussions` })
        break
      case "meetings":
        breadcrumbs.push({ label: t('breadcrumb.community'), href: `/${locale}/community` })
        breadcrumbs.push({ label: t('breadcrumb.meetings'), href: `/${locale}/meetings` })
        break
      case "learning-log":
        breadcrumbs.push({ label: t('breadcrumb.learning_log'), href: `/${locale}/learning-log` })
        break
      case "account":
        breadcrumbs.push({ label: t('breadcrumb.my_account'), href: `/${locale}/account` })
        break
      case "dashboard":
        // Dashboard doesn't need additional breadcrumbs
        break
      default:
        // Handle any other routes
        break
    }
  }

  return breadcrumbs
}

export function Layout({ children }: LayoutProps) {
  const pathname = usePathname()
  const params = useParams()
  const locale = params.locale as string || 'en'
  const { t } = useTranslation()
  const [breadcrumbs, setBreadcrumbs] = useState(getBreadcrumbs(pathname, locale, t))

  // Update breadcrumbs when pathname changes and clear stale data
  useEffect(() => {
    // Clear module/chapter data when navigating away from modules
    if (!pathname.startsWith(`/${locale}/modules`)) {
      localStorage.removeItem('currentModule')
      localStorage.removeItem('currentChapter')
    }

    // Update breadcrumbs
    setBreadcrumbs(getBreadcrumbs(pathname, locale, t))
  }, [pathname, locale, t])

  // Listen for breadcrumb update events
  useEffect(() => {
    const handleBreadcrumbUpdate = () => {
      setBreadcrumbs(getBreadcrumbs(pathname, locale, t))
    }

    window.addEventListener('breadcrumb-update', handleBreadcrumbUpdate)

    return () => {
      window.removeEventListener('breadcrumb-update', handleBreadcrumbUpdate)
    }
  }, [pathname, locale, t])

  const isAuthPage = pathname === `/${locale}/login` || pathname === `/${locale}/forgot-password` || pathname === `/${locale}/reset-password`

  if (isAuthPage) {
    return <>{children}</>
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <div className="flex items-center gap-2 flex-1">
            <div className="flex md:hidden">

            <SidebarTrigger className="-ml-1 " />
            {/* <Separator orientation="vertical" className="mr-2 h-4 " /> */}
            </div>
            <Breadcrumb items={breadcrumbs} className="hidden md:flex" />
          </div>
          <div className="flex items-center gap-3">
            <SearchBar />
            <NotificationsPopup />
            <UserProfileDropdown />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="min-h-[100vh] flex-1 bg-muted/50 md:min-h-min">
            <div className=" bg-white shadow-lg border">{children}</div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
