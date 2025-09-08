"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BookOpen,
  Search,
  Clock,
  Play,
  CheckCircle,
  Lock,
  TrendingUp,
  Filter,
} from "lucide-react";
import Link from "next/link";
import { moduleService, type Module } from "@/services/module.service";
import { progressService } from "@/services/progress.service";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDuration, getDifficultyColor } from "@/lib/utils";
import { useSearchParams, useRouter } from "next/navigation";
import { MODULE_STATUS } from "@/constants/status";
import { useTranslation } from "react-i18next";
import { useParams } from "next/navigation";

interface LocalModule {
  id: string;
  subject: string;
  title: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  progress: number;
  status: keyof typeof MODULE_STATUS | "locked";
  tags: string[];
  thumbnail: string;
  features: string[];
  prerequisites?: string[];
  // Progress data from API
  progressData?: {
    status: string;
    progress_percentage: number;
    chapters_completed: number;
    total_chapters: number;
    module_quiz_completed: boolean;
    started_at?: string;
    last_accessed_at?: string;
  };
}

// These will be populated with translations in the component
const difficulties: string[] = [];
const statuses: string[] = [];
const sortOrders: { label: string; value: string }[] = [];

const transformModule = (apiModule: Module): LocalModule => {
  // Determine status based on progress data
  let status: keyof typeof MODULE_STATUS | "locked" = MODULE_STATUS.NOT_STARTED;
  let progress = 0;
  let progressData = undefined;

  if (apiModule.progress) {
    // Only extract the fields we need for display
    progressData = {
      status: apiModule.progress.status,
      progress_percentage: apiModule.progress.progress_percentage,
      chapters_completed: apiModule.progress.chapters_completed,
      total_chapters: apiModule.progress.total_chapters,
      module_quiz_completed: apiModule.progress.module_quiz_completed,
      started_at: apiModule.progress.started_at,
      last_accessed_at: apiModule.progress.last_accessed_at,
    };

    progress = apiModule.progress.progress_percentage || 0;

    if (apiModule.progress.status === MODULE_STATUS.COMPLETED) {
      status = MODULE_STATUS.COMPLETED;
    } else if (apiModule.progress.status === MODULE_STATUS.IN_PROGRESS) {
      status = MODULE_STATUS.IN_PROGRESS;
    } else {
      status = MODULE_STATUS.NOT_STARTED;
    }
  }

  const transformedModule = {
    id: apiModule._id,
    subject: apiModule.subject,
    title: apiModule.title,
    description: apiModule.description,
    difficulty: (apiModule.difficulty.charAt(0) +
      apiModule.difficulty.slice(1).toLowerCase()) as
      | "Beginner"
      | "Intermediate"
      | "Advanced",
    duration: formatDuration(apiModule.duration),
    progress,
    status,
    tags: apiModule.tags,
    thumbnail: process.env.NEXT_PUBLIC_NODE_ENV === "production"? apiModule.thumbnail : `${process.env.NEXT_PUBLIC_FRONT_URL}/${apiModule.thumbnail}`,
    features: [
      "Video Lectures",
      "Interactive Quizzes",
      "Discussion Forums",
      "Downloadable Resources",
    ],
    progressData,
  };

  return transformedModule;
};

export default function ModulesPage() {
  const { t } = useTranslation();
  const params = useParams();
  const locale = params.locale as string;

  // Populate arrays with translated values
  const difficulties = [
    t("module_pages.filter_options.all"),
    t("module_pages.filter_options.beginner"),
    t("module_pages.filter_options.intermediate"),
    t("module_pages.filter_options.advanced"),
  ];

  const statuses = [
    t("module_pages.filter_options.all"),
    t("module_pages.filter_options.not_started"),
    t("module_pages.filter_options.in_progress"),
    t("module_pages.filter_options.completed"),
  ];

  const sortOrders = [
    { label: t("module_pages.filter_options.ascending"), value: "asc" },
    { label: t("module_pages.filter_options.descending"), value: "desc" },
  ];
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [pendingDebounce, setPendingDebounce] = useState(false);

  const [modules, setModules] = useState<LocalModule[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [totalModules, setTotalModules] = useState<number>(0);
  const [dashboardData, setDashboardData] = useState<{
    total_modules: number;
    completed_modules: number;
    overall_progress: number;
    in_progress_modules: number;
  } | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const abortController = useRef<AbortController | null>(null);
  const dashboardLoadedRef = useRef(false);

  // Set initial filter values after translations are loaded
  useEffect(() => {
    setSelectedDifficulty(t("module_pages.filter_options.all"));
    setSelectedStatus(t("module_pages.filter_options.all"));
  }, [t]);

  // Handle URL parameters on page load
  useEffect(() => {
    const progressStatus = searchParams.get("progress_status");
    const difficulty = searchParams.get("difficulty");
    const text = searchParams.get("text");

    // Reset filters if no parameters are present
    if (!progressStatus && !difficulty && !text) {
      setSelectedStatus(t("module_pages.filter_options.all"));
      setSelectedDifficulty(t("module_pages.filter_options.all"));
      setSearchTerm("");
    } else {
      // Set status filter if present
      if (progressStatus) {
        // Map API status value to display text
        const getDisplayStatus = (apiStatus: string) => {
          switch (apiStatus) {
            case MODULE_STATUS.NOT_STARTED:
              return t("module_pages.filter_options.not_started");
            case MODULE_STATUS.IN_PROGRESS:
              return t("module_pages.filter_options.in_progress");
            case MODULE_STATUS.COMPLETED:
              return t("module_pages.filter_options.completed");
            case "locked":
              return t("module_pages.locked");
            default:
              return t("module_pages.filter_options.all");
          }
        };

        const displayStatus = getDisplayStatus(progressStatus);
        setSelectedStatus(displayStatus);
      }

      // Set difficulty filter if present
      if (difficulty) {
        // Map API difficulty value to display text
        const getDisplayDifficulty = (apiDifficulty: string) => {
          switch (apiDifficulty.toUpperCase()) {
            case "BEGINNER":
              return t("module_pages.filter_options.beginner");
            case "INTERMEDIATE":
              return t("module_pages.filter_options.intermediate");
            case "ADVANCED":
              return t("module_pages.filter_options.advanced");
            default:
              return (
                apiDifficulty.charAt(0) + apiDifficulty.slice(1).toLowerCase()
              );
          }
        };
        const displayDifficulty = getDisplayDifficulty(difficulty);
        setSelectedDifficulty(displayDifficulty);
      }

      // Set search term if present
      if (text) {
        setSearchTerm(text);
      }
    }
  }, [searchParams]);

  // Update URL when status filter changes
  const handleStatusChange = (status: string) => {
    setSelectedStatus(status);

    // Map display text to API status value for URL
    const getApiStatusValue = (displayStatus: string) => {
      switch (displayStatus) {
        case t("module_pages.filter_options.not_started"):
          return MODULE_STATUS.NOT_STARTED;
        case t("module_pages.filter_options.in_progress"):
          return MODULE_STATUS.IN_PROGRESS;
        case t("module_pages.filter_options.completed"):
          return MODULE_STATUS.COMPLETED;
        case t("module_pages.locked"):
          return "locked";
        default:
          return "";
      }
    };

    const apiStatus = getApiStatusValue(status);

    // Update URL with new status
    const params = new URLSearchParams(searchParams.toString());
    if (status === t("module_pages.filter_options.all")) {
      params.delete("progress_status");
    } else {
      params.set("progress_status", apiStatus);
    }

    const newUrl = params.toString() ? `?${params.toString()}` : "/modules";
    router.push(newUrl);
  };

  // Update URL when difficulty filter changes
  const handleDifficultyChange = (difficulty: string) => {
    setSelectedDifficulty(difficulty);

    const params = new URLSearchParams(searchParams.toString());
    if (difficulty === t("module_pages.filter_options.all")) {
      params.delete("difficulty");
    } else {
      // Map display difficulty to API difficulty value
      const getApiDifficultyValue = (displayDifficulty: string) => {
        switch (displayDifficulty) {
          case t("module_pages.filter_options.beginner"):
            return "BEGINNER";
          case t("module_pages.filter_options.intermediate"):
            return "INTERMEDIATE";
          case t("module_pages.filter_options.advanced"):
            return "ADVANCED";
          default:
            return displayDifficulty.toUpperCase();
        }
      };
      params.set("difficulty", getApiDifficultyValue(difficulty));
    }

    const newUrl = params.toString() ? `?${params.toString()}` : "/modules";
    router.push(newUrl);
  };

  // Update URL when search term changes
  const handleSearchChange = (term: string) => {
    setSearchTerm(term);

    const params = new URLSearchParams(searchParams.toString());
    if (!term.trim()) {
      params.delete("text");
    } else {
      params.set("text", term);
    }

    const newUrl = params.toString() ? `?${params.toString()}` : "/modules";
    router.push(newUrl);
  };

  const loadDashboardData = useCallback(async () => {
    if (dashboardLoadedRef.current) return;

    setDashboardLoading(true);
    try {
      // Get user data from localStorage
      const userStr = localStorage.getItem("user");
      if (!userStr) {
        console.warn("User data not found in localStorage");
        return;
      }

      const user = JSON.parse(userStr);
      const response = await progressService.getDashboardData(
        user.school_id,
        user.id
      );

      if (response.success && response.data) {
        setDashboardData({
          total_modules: response.data.data.overview.total_modules,
          completed_modules: response.data.data.overview.completed_modules,
          in_progress_modules: response.data.data.overview.in_progress_modules,
          overall_progress: response.data.data.overview.average_progress,
        });
        dashboardLoadedRef.current = true;
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const loadModules = useCallback(
    async (
      pageNum: number,
      reset = false,
      paramsOverride: Record<string, any> = {},
      signal?: AbortSignal
    ) => {
      setLoading(true);
      setError(null);

      // Map display text to API status values
      const getApiStatusValue = (displayStatus: string) => {
        switch (displayStatus) {
          case t("module_pages.filter_options.not_started"):
            return MODULE_STATUS.NOT_STARTED;
          case t("module_pages.filter_options.in_progress"):
            return MODULE_STATUS.IN_PROGRESS;
          case t("module_pages.filter_options.completed"):
            return MODULE_STATUS.COMPLETED;
          case t("module_pages.locked"):
            return "locked";
          default:
            return displayStatus;
        }
      };

      // Map display text to API difficulty values
      const getApiDifficultyValue = (displayDifficulty: string) => {
        switch (displayDifficulty) {
          case t("module_pages.filter_options.beginner"):
            return "BEGINNER";
          case t("module_pages.filter_options.intermediate"):
            return "INTERMEDIATE";
          case t("module_pages.filter_options.advanced"):
            return "ADVANCED";
          default:
            return displayDifficulty.toUpperCase();
        }
      };

      const params: Record<string, any> = {
        page: pageNum,
        limit: 9,
        ...(searchTerm ? { text: searchTerm } : {}),
        difficulty:
          selectedDifficulty !== t("module_pages.filter_options.all")
            ? getApiDifficultyValue(selectedDifficulty)
            : undefined,
        progress_status:
          selectedStatus !== t("module_pages.filter_options.all")
            ? getApiStatusValue(selectedStatus)
            : undefined,
        sortBy,
        sortOrder,
        ...paramsOverride,
      };
      Object.keys(params).forEach(
        (key) => params[key] === undefined && delete params[key]
      );
      try {
        const response = await moduleService.getAllModules(params, signal);
        if (response.success && response.data) {
          const transformedModules = response.data.data.map(transformModule);
          if (reset) {
            setModules(transformedModules);
          } else {
            setModules((prev) => [...prev, ...transformedModules]);
          }
          setHasMore(response.data.pagination_data.hasNext);
          setPage(pageNum);
          setTotalModules(response.data.pagination_data.total);

          // Load dashboard data after modules are loaded (only once)
          if (reset && !dashboardLoadedRef.current) {
            loadDashboardData();
          }
        } else {
          setError(response.error || "Failed to load modules");
        }
      } catch (err: any) {
        if (err.name === "AbortError") return;
        setError("Failed to load modules");
        console.error("Error loading modules:", err);
      } finally {
        setLoading(false);
      }
    },
    [
      searchTerm,
      selectedDifficulty,
      selectedStatus,
      sortBy,
      sortOrder,
      loadDashboardData,
    ]
  );

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (abortController.current) abortController.current.abort();
    abortController.current = new AbortController();
    setPendingDebounce(true);
    debounceTimer.current = setTimeout(() => {
      setModules([]);
      setLoading(true);
      setPendingDebounce(false);
      loadModules(1, true, {}, abortController.current?.signal);
    }, 100);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (abortController.current) abortController.current.abort();
      setPendingDebounce(false);
    };
  }, [searchTerm, selectedDifficulty, selectedStatus, sortBy, sortOrder]);

  const loadMore = useCallback(() => {
    if (page === 1 && modules.length === 0) return;
    if (hasMore && !loading) {
      if (abortController.current) abortController.current.abort();
      abortController.current = new AbortController();
      loadModules(page + 1, false, {}, abortController.current.signal);
    }
  }, [hasMore, loading, page, modules.length, loadModules]);

  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop >=
        document.documentElement.offsetHeight - 1000
      ) {
        loadMore();
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loadMore]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case MODULE_STATUS.COMPLETED:
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case MODULE_STATUS.IN_PROGRESS:
        return <Play className="h-4 w-4 text-blue-600" />;
      case "locked":
        return <Lock className="h-4 w-4 text-gray-400" />;
      default:
        return <BookOpen className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case MODULE_STATUS.COMPLETED:
        return "bg-green-100 text-green-800";
      case MODULE_STATUS.IN_PROGRESS:
        return "bg-blue-100 text-blue-800";
      case "locked":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case MODULE_STATUS.COMPLETED:
        return t("module_pages.filter_options.completed");
      case MODULE_STATUS.IN_PROGRESS:
        return t("module_pages.filter_options.in_progress");
      case MODULE_STATUS.NOT_STARTED:
        return t("module_pages.filter_options.not_started");
      case "locked":
        return t("module_pages.locked");
      default:
        return t("module_pages.filter_options.not_started");
    }
  };

  const getDisplayDifficulty = (apiDifficulty: string) => {
    switch (apiDifficulty.toUpperCase()) {
      case "BEGINNER":
        return t("module_pages.filter_options.beginner");
      case "INTERMEDIATE":
        return t("module_pages.filter_options.intermediate");
      case "ADVANCED":
        return t("module_pages.filter_options.advanced");
      default:
        return apiDifficulty.charAt(0) + apiDifficulty.slice(1).toLowerCase();
    }
  };

  const ModuleCard = ({ module }: { module: LocalModule }) => (
    <Link
      href={`/${params.locale}/modules/${module.id}`}
      onClick={() => {
        // Store module data in localStorage
        localStorage.setItem(
          "currentModule",
          JSON.stringify({
            id: module.id,
            title: module.title,
            description: module.description,
            difficulty: module.difficulty,
          })
        );
      }}
      className="block"
    >
      <Card className="group hover:shadow-lg transition-all duration-200 overflow-hidden cursor-pointer">
        <div className="aspect-video bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
          <img
            src={module.thumbnail || "/placeholder.svg"}
            alt={module.title}
            className="w-full h-full object-cover border-b-2 border-gray-200"
          />
        </div>
        <CardHeader className="pb-2 sm:pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="min-h-[48px] sm:min-h-[56px] text-base sm:text-lg line-clamp-2 group-hover:text-blue-600 transition-colors">
                {module.title}
              </CardTitle>
              <CardDescription className="min-h-[36px] sm:min-h-[40px] mt-1 line-clamp-2 text-sm">
                {module.description}
              </CardDescription>
            </div>
            <div className="mt-2">{getStatusIcon(module.status)}</div>
          </div>
          <div className="flex items-center space-x-1 sm:space-x-2 mt-2">
            <Badge
              className={`${getDifficultyColor(module.difficulty)} text-xs`}
            >
              {getDisplayDifficulty(module.difficulty)}
            </Badge>
            <Badge className={`${getStatusColor(module.status)} text-xs`}>
              {getStatusText(module.status)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between text-xs sm:text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>{module.duration}</span>
              </div>
              {module.status === MODULE_STATUS.IN_PROGRESS &&
                module.progressData &&
                typeof module.progressData.chapters_completed === "number" &&
                typeof module.progressData.total_chapters === "number" && (
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <span>
                      {module.progressData.chapters_completed}/
                      {module.progressData.total_chapters} chapters
                    </span>
                  </div>
                )}
            </div>

            {/* Progress bar for in-progress modules */}
            {module.status === MODULE_STATUS.IN_PROGRESS &&
              module.progressData &&
              typeof module.progress === "number" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-gray-600">
                      {t("module_pages.progress")}
                    </span>
                    <span className="font-medium">{module.progress}%</span>
                  </div>
                  <Progress value={module.progress} className="h-2" />
                </div>
              )}

            <div className="min-h-[40px] sm:min-h-[48px]">
              <div className="flex flex-wrap gap-1 ">
                {module.tags.slice(0, 3).map((tag) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="text-xs line-clamp-1"
                  >
                    {tag}
                  </Badge>
                ))}
                {module.tags.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{module.tags.length - 3}
                  </Badge>
                )}
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                className="w-full text-xs sm:text-sm"
                disabled={module.status === "locked"}
                onClick={(e) => {
                  // Prevent the card click when button is clicked
                  e.preventDefault();
                  e.stopPropagation();

                  // Navigate to module details
                  router.push(`/${params.locale}/modules/${module.id}`);
                }}
              >
                {module.status === MODULE_STATUS.COMPLETED
                  ? t("module_pages.review")
                  : module.status === MODULE_STATUS.IN_PROGRESS
                  ? t("module_pages.continue")
                  : module.status === "locked"
                  ? t("module_pages.locked")
                  : t("module_pages.start_learning")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  if (error && modules.length === 0 && !loading && !pendingDebounce) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
        <Card>
          <CardContent className="p-8 text-center">
            <BookOpen className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t("module_pages.error_loading_modules")}
            </h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => loadModules(1, true)}>
              {t("module_pages.try_again")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
          <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
          {t("module_pages.learning_modules")}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          {t("module_pages.explore_psychology_curriculum")}
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card>
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center space-x-2">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
              <div>
                <div className="text-lg sm:text-2xl font-bold">
                  {dashboardLoading ? (
                    <Skeleton className="h-6 w-8" />
                  ) : (
                    dashboardData?.total_modules
                  )}
                </div>
                <p className="text-xs sm:text-sm text-gray-600">
                  {t("module_pages.total_modules")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
              <div>
                <div className="text-lg sm:text-2xl font-bold">
                  {dashboardLoading ? (
                    <Skeleton className="h-6 w-8" />
                  ) : (
                    dashboardData?.completed_modules
                  )}
                </div>
                <p className="text-xs sm:text-sm text-gray-600">
                  {t("module_pages.completed")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center space-x-2">
              <Play className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
              <div>
                <div className="text-lg sm:text-2xl font-bold">
                  {dashboardLoading ? (
                    <Skeleton className="h-6 w-8" />
                  ) : (
                    dashboardData?.in_progress_modules
                  )}
                </div>
                <p className="text-xs sm:text-sm text-gray-600">
                  {t("module_pages.in_progress")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
              <div>
                <div className="text-lg sm:text-2xl font-bold">
                  {dashboardLoading ? (
                    <Skeleton className="h-6 w-8" />
                  ) : (
                    dashboardData?.overall_progress + "%"
                  )}
                </div>
                <p className="text-xs sm:text-sm text-gray-600">
                  {t("module_pages.overall_progress")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="p-2 sm:p-4">
          <div className="flex flex-col space-y-3 sm:space-y-4 lg:flex-row lg:space-y-0 lg:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder={t("module_pages.search_modules_descriptions")}
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-10 text-sm sm:text-base"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 lg:flex lg:flex-row gap-2 lg:gap-2">
              <Select
                value={selectedDifficulty}
                onValueChange={handleDifficultyChange}
              >
                <SelectTrigger className="w-full text-xs sm:text-sm">
                  <SelectValue placeholder={t("module_pages.difficulty")} />
                </SelectTrigger>
                <SelectContent>
                  {difficulties.map((difficulty) => (
                    <SelectItem key={difficulty} value={difficulty}>
                      {difficulty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedStatus} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-full text-xs sm:text-sm">
                  <SelectValue placeholder={t("module_pages.status")} />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full text-xs sm:text-sm">
                  <SelectValue placeholder={t("module_pages.sort_by")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">
                    {t("module_pages.latest")}
                  </SelectItem>
                  <SelectItem value="title">
                    {t("module_pages.title")}
                  </SelectItem>
                  <SelectItem value="difficulty">
                    {t("module_pages.difficulty")}
                  </SelectItem>
                  <SelectItem value="duration">
                    {t("module_pages.duration")}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger className="w-full text-xs sm:text-sm">
                  <SelectValue placeholder={t("module_pages.order")} />
                </SelectTrigger>
                <SelectContent>
                  {sortOrders.map((order) => (
                    <SelectItem key={order.value} value={order.value}>
                      {order.value === "asc"
                        ? t("module_pages.ascending")
                        : t("module_pages.descending")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs sm:text-sm text-gray-600">
            {t("module_pages.showing_modules", {
              count: modules.length,
              total: totalModules,
            })}
          </p>
        </div>
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module: LocalModule) => (
            <ModuleCard key={module.id} module={module} />
          ))}
        </div>
        {loading && (
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-video w-full" />
                <CardHeader className="pb-3">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2 mb-2" />
                  <div className="flex space-x-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-1/3 mb-2" />
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <Skeleton className="h-10 w-full mt-4" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        {hasMore && !loading && modules.length > 0 && (
          <div className="flex justify-center py-4">
            <Button onClick={loadMore} variant="outline">
              {t("module_pages.load_more_modules")}
            </Button>
          </div>
        )}
        {modules.length === 0 && !loading && !pendingDebounce && (
          <Card>
            <CardContent className="p-8 text-center">
              <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {t("module_pages.no_modules_found")}
              </h3>
              <p className="text-gray-600 mb-4">
                {t("module_pages.try_adjusting_filters")}
              </p>
              <Button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedDifficulty(t("module_pages.filter_options.all"));
                  setSelectedStatus(t("module_pages.filter_options.all"));

                  // Clear URL parameters
                  router.push(`/${params.locale}/modules`);
                }}
              >
                {t("module_pages.clear_filters")}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
