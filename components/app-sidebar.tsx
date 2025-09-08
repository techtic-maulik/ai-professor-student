"use client";

import type * as React from "react";
import {
  BookOpen,
  GalleryVerticalEnd,
  Users,
  FileText,
  Home,
  ClipboardList,
  MessageSquare,
  GraduationCap,
  Video,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useParams } from "next/navigation";

import { NavMain } from "@/components/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { LanguageSwitcher } from "@/components/language-switcher";
import { authService } from "@/services/auth.service";
import { useEffect, useState } from "react";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation();
  const params = useParams();
  const locale = params.locale as string;
  const user = authService.getCurrentUser();
  const [schoolLogo, setSchoolLogo] = useState<string | null>(null);

  useEffect(() => {
    // Set school logo if available
    if (user.school_logo) {
      setSchoolLogo(
        process.env.NEXT_PUBLIC_NODE_ENV === "production"
          ? user.school_logo
          : `${process.env.NEXT_PUBLIC_FRONT_URL || ""}/${user.school_logo}`
      );
    }
  }, []);

  // This is sample data.
  const data = {
    user: {
      name: t("navigation.student_portal"),
      email: "student@example.com",
      avatar: "/avatars/student.jpg",
    },
    teams: [
      {
        name: t("navigation.learning_platform"),
        logo: GalleryVerticalEnd,
        plan: "Student",
      },
    ],
    navMain: [
      {
        title: t("navigation.dashboard"),
        url: "/dashboard",
        icon: Home,
        isActive: true,
      },
      {
        title: t("navigation.modules"),
        url: "/modules",
        icon: BookOpen,
        items: [
          {
            title: t("navigation.all_modules"),
            url: "/modules",
          },
          {
            title: t("navigation.in_progress"),
            url: "/modules?progress_status=IN_PROGRESS",
          },
          {
            title: t("navigation.completed"),
            url: "/modules?progress_status=COMPLETED",
          },
        ],
      },
      // {
      //   title: "Community",
      //   url: "/community",
      //   icon: Users,
      //   items: [
      //     {
      //       title: "Forum",
      //       url: "/community",
      //     },
      //     {
      //       title: "Discussions",
      //       url: "/community?tab=discussions",
      //     },
      //     {
      //       title: "Meetings",
      //       url: "/community?tab=meetings",
      //     },
      //     {
      //       title: "Archive",
      //       url: "/community?tab=archive",
      //     },
      //   ],
      // },
      {
        title: t("navigation.community"),
        url: "/community",
        icon: Users,
      },
      {
        title: t("navigation.learning_log"),
        url: "/learning-log",
        icon: MessageSquare,
      },
      {
        title: t("navigation.my_quizzes"),
        url: "/my-quizzes",
        icon: ClipboardList,
      },
    ],
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-4 py-4">
          <div className="flex-1 min-w-0">
            {/* Logo and School Name Container */}
            <div className="flex text-center flex-col items-center space-y-3">
              <div className="flex-shrink-0">
                {schoolLogo ? (
                  <img
                    src={schoolLogo}
                    alt={t("schoolLogo")}
                    className="max-w-40 max-h-40 rounded-lg object-cover border border-gray-200 shadow-sm"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
                    <GraduationCap className="h-6 w-6 text-white" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-base font-bold leading-tight break-words text-gray-900">
                  {user?.school_name || t("aiProfessor")}
                </h1>
              </div>
            </div>
          </div>
          {/* <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GalleryVerticalEnd className="size-4" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{user?.school_name}</span>
            <span className="truncate text-xs">{t('navigation.learning_platform')}</span>
          </div> */}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarRail />
      <div className="p-4 border-t">
        <LanguageSwitcher />
      </div>
    </Sidebar>
  );
}
