"use client"

import { useState, useMemo } from "react"
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MentionRenderer } from "@/components/community/MentionRenderer"
import {
  MessageSquare,
  Users,
  Video,
  Search,
  Plus,
  Clock,
  Pin,
  CheckCircle,
  AlertCircle,
  Calendar,
  MessageCircle,
  User,
  GraduationCap,
} from "lucide-react"

interface Discussion {
  id: string
  title: string
  content: string
  author: {
    name: string
    avatar: string
    role: "student" | "professor" | "ta"
  }
  timestamp: string
  category: string
  type: "question" | "discussion" | "announcement"
  status: "open" | "answered" | "closed"
  participants: number
  replies: number
  views: number
  isPinned: boolean
  isUrgent: boolean
  tags: string[]
  lastActivity: string
  module?: string
}

interface ProfessorOfficeHours {
  id: string
  professor: {
    name: string
    avatar: string
    title: string
    department: string
  }
  subject: string
  date: string
  time: string
  duration: string
  availableSlots: number
  totalSlots: number
  status: "upcoming" | "live" | "completed"
  description: string
  meetingLink?: string
}

const discussions: Discussion[] = [
  {
    id: "1",
    title: "Understanding Cognitive Behavioral Therapy Techniques",
    content:
      "I'm having trouble grasping the practical application of CBT techniques in real therapy sessions. Could someone explain how to effectively implement thought challenging with clients who are resistant to the process?",
    author: {
      name: "Sarah Chen",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "student",
    },
    timestamp: "2 hours ago",
    category: "Therapeutic Techniques",
    type: "question",
    status: "open",
    participants: 8,
    replies: 12,
    views: 156,
    isPinned: false,
    isUrgent: false,
    tags: ["CBT", "therapy", "techniques"],
    lastActivity: "30 minutes ago",
    module: "Cognitive Psychology",
  },
  {
    id: "2",
    title: "Research Ethics in Psychology - Important Guidelines",
    content:
      "Following recent discussions about research methodology, I want to highlight some key ethical considerations when conducting psychological research. Please review the attached guidelines before starting your research projects.",
    author: {
      name: "Dr. Michael Johnson",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "professor",
    },
    timestamp: "1 day ago",
    category: "Research Methods",
    type: "announcement",
    status: "open",
    participants: 45,
    replies: 8,
    views: 234,
    isPinned: true,
    isUrgent: true,
    tags: ["ethics", "research", "guidelines"],
    lastActivity: "2 hours ago",
    module: "Research Methods",
  },
  {
    id: "3",
    title: "Group Study Session for Developmental Psychology",
    content:
      "Looking to organize a study group for the upcoming developmental psychology exam. We can meet weekly to discuss key concepts, share notes, and practice with case studies. Who's interested?",
    author: {
      name: "Alex Rodriguez",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "student",
    },
    timestamp: "3 days ago",
    category: "Study Groups",
    type: "discussion",
    status: "open",
    participants: 15,
    replies: 23,
    views: 189,
    isPinned: false,
    isUrgent: false,
    tags: ["study-group", "developmental", "exam-prep"],
    lastActivity: "1 day ago",
    module: "Developmental Psychology",
  },
  {
    id: "4",
    title: "Statistical Analysis Software Recommendations",
    content:
      "What statistical software do you recommend for psychology research? I'm comparing SPSS, R, and Python for my thesis project. Any insights on pros and cons would be helpful.",
    author: {
      name: "Emily Watson",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "student",
    },
    timestamp: "5 days ago",
    category: "Research Methods",
    type: "question",
    status: "answered",
    participants: 12,
    replies: 18,
    views: 267,
    isPinned: false,
    isUrgent: false,
    tags: ["statistics", "software", "research"],
    lastActivity: "3 days ago",
    module: "Research Methods",
  },
]

const officeHours: ProfessorOfficeHours[] = [
  {
    id: "1",
    professor: {
      name: "Dr. Sarah Johnson",
      avatar: "/placeholder.svg?height=40&width=40",
      title: "Professor of Clinical Psychology",
      department: "Psychology Department",
    },
    subject: "Clinical Psychology & Therapy Techniques",
    date: "2024-01-15",
    time: "2:00 PM - 4:00 PM",
    duration: "2 hours",
    availableSlots: 3,
    totalSlots: 8,
    status: "upcoming",
    description:
      "Office hours for discussing clinical psychology concepts, therapy techniques, and case study analysis.",
    meetingLink: "https://meet.example.com/office-hours-johnson",
  },
  {
    id: "2",
    professor: {
      name: "Dr. Michael Chen",
      avatar: "/placeholder.svg?height=40&width=40",
      title: "Associate Professor of Cognitive Psychology",
      department: "Psychology Department",
    },
    subject: "Cognitive Psychology & Research Methods",
    date: "2024-01-14",
    time: "10:00 AM - 12:00 PM",
    duration: "2 hours",
    availableSlots: 0,
    totalSlots: 6,
    status: "live",
    description: "Discussing cognitive psychology theories, memory research, and experimental design.",
    meetingLink: "https://meet.example.com/office-hours-chen",
  },
  {
    id: "3",
    professor: {
      name: "Dr. Lisa Thompson",
      avatar: "/placeholder.svg?height=40&width=40",
      title: "Professor of Developmental Psychology",
      department: "Psychology Department",
    },
    subject: "Developmental Psychology & Lifespan Development",
    date: "2024-01-12",
    time: "3:00 PM - 5:00 PM",
    duration: "2 hours",
    availableSlots: 0,
    totalSlots: 10,
    status: "completed",
    description: "Office hours focused on developmental theories, child psychology, and aging processes.",
  },
]

export default function DiscussionsPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedType, setSelectedType] = useState("All")
  const [selectedStatus, setSelectedStatus] = useState("All")
  const [sortBy, setSortBy] = useState("recent")

  const categories = [
    "All",
    "Therapeutic Techniques",
    "Research Methods",
    "Study Groups",
    "Clinical Psychology",
    "Cognitive Psychology",
    "Developmental Psychology",
    "General Discussion",
  ]

  const types = ["All", "Question", "Discussion", "Announcement"]
  const statuses = ["All", "Open", "Answered", "Closed"]

  const filteredDiscussions = useMemo(() => {
    const filtered = discussions.filter((discussion) => {
      const matchesSearch =
        discussion.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        discussion.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        discussion.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesCategory = selectedCategory === "All" || discussion.category === selectedCategory
      const matchesType = selectedType === "All" || discussion.type.toLowerCase() === selectedType.toLowerCase()
      const matchesStatus = selectedStatus === "All" || discussion.status.toLowerCase() === selectedStatus.toLowerCase()

      return matchesSearch && matchesCategory && matchesType && matchesStatus
    })

    // Sort discussions
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "recent":
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        case "popular":
          return b.views - a.views
        case "replies":
          return b.replies - a.replies
        case "activity":
          return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime()
        default:
          return 0
      }
    })

    return filtered
  }, [searchTerm, selectedCategory, selectedType, selectedStatus, sortBy])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "answered":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "closed":
        return <AlertCircle className="h-4 w-4 text-gray-600" />
      default:
        return <MessageCircle className="h-4 w-4 text-blue-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "answered":
        return "bg-green-100 text-green-800"
      case "closed":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-blue-100 text-blue-800"
    }
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "professor":
        return <GraduationCap className="h-4 w-4 text-purple-600" />
      case "ta":
        return <User className="h-4 w-4 text-orange-600" />
      default:
        return <User className="h-4 w-4 text-blue-600" />
    }
  }

  const getOfficeHoursStatusColor = (status: string) => {
    switch (status) {
      case "upcoming":
        return "bg-blue-100 text-blue-800"
      case "live":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="h-8 w-8 text-blue-600" />
            {t("discussions.student_professor_discussions")}
          </h1>
          <p className="text-muted-foreground">
            {t("discussions.engage_academic_discussions")}
          </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">{discussions.length}</p>
                <p className="text-sm text-gray-600">{t("discussions.active_discussions")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{discussions.filter((d) => d.status === "answered").length}</p>
                <p className="text-sm text-gray-600">{t("discussions.answered_questions")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-2xl font-bold">{discussions.reduce((acc, d) => acc + d.participants, 0)}</p>
                <p className="text-sm text-gray-600">{t("discussions.total_participants")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Video className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-2xl font-bold">{officeHours.filter((oh) => oh.status === "upcoming").length}</p>
                <p className="text-sm text-gray-600">{t("discussions.upcoming_office_hours")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="discussions" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="discussions" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              {t("discussions.discussions")}
            </TabsTrigger>
            <TabsTrigger value="office-hours" className="flex items-center gap-2">
              <Video className="h-4 w-4" />
              {t("discussions.office_hours")}
            </TabsTrigger>
        </TabsList>

        {/* Discussions Tab */}
        <TabsContent value="discussions" className="space-y-6">
          {/* Discussion Controls */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4 md:items-center">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder={t("search_discussions_questions_announcements")}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-full md:w-48">
                      <SelectValue placeholder={t("category")} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedType} onValueChange={setSelectedType}>
                    <SelectTrigger className="w-full md:w-32">
                      <SelectValue placeholder={t("type")} />
                    </SelectTrigger>
                    <SelectContent>
                      {types.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-full md:w-32">
                      <SelectValue placeholder={t("status")} />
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
                    <SelectTrigger className="w-full md:w-32">
                      <SelectValue placeholder={t("sort_by")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">{t("recent")}</SelectItem>
                      <SelectItem value="popular">{t("popular")}</SelectItem>
                      <SelectItem value="replies">{t("most_replies")}</SelectItem>
                      <SelectItem value="activity">{t("last_activity")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    {t("new_discussion")}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Discussions List */}
          <div className="space-y-4">
            {filteredDiscussions.map((discussion) => (
              <Card key={discussion.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={discussion.author.avatar || "/placeholder.svg"} />
                      <AvatarFallback>{discussion.author.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            {discussion.isPinned && <Pin className="h-4 w-4 text-blue-600" />}
                            {discussion.isUrgent && <AlertCircle className="h-4 w-4 text-red-600" />}
                            <h3 className="font-semibold text-lg hover:text-blue-600 cursor-pointer line-clamp-1">
                              {discussion.title}
                            </h3>
                          </div>
                          <div className="text-gray-600 mb-3 line-clamp-2">
                            <MentionRenderer content={discussion.content} />
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          {getStatusIcon(discussion.status)}
                          <Badge className={getStatusColor(discussion.status)}>{discussion.status}</Badge>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                        <div className="flex items-center space-x-1">
                          {getRoleIcon(discussion.author.role)}
                          <span>{discussion.author.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {discussion.author.role}
                          </Badge>
                        </div>
                        <span className="flex items-center space-x-1">
                          <Clock className="h-4 w-4" />
                          <span>{discussion.timestamp}</span>
                        </span>
                        {discussion.module && (
                          <Badge variant="outline" className="text-xs">
                            {discussion.module}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline">{discussion.category}</Badge>
                          <Badge variant="outline" className="capitalize">
                            {discussion.type}
                          </Badge>
                          {discussion.tags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <span className="flex items-center space-x-1">
                            <MessageCircle className="h-4 w-4" />
                            <span>{discussion.replies}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Users className="h-4 w-4" />
                            <span>{discussion.participants}</span>
                          </span>
                          <span>{t("last_activity")}: {discussion.lastActivity}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {filteredDiscussions.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center">
                  <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{t("no_discussions_found")}</h3>
                  <p className="text-gray-600 mb-4">
                    {t("try_adjusting_search_criteria_filters")}
                  </p>
                  <Button
                    onClick={() => {
                      setSearchTerm("")
                      setSelectedCategory("All")
                      setSelectedType("All")
                      setSelectedStatus("All")
                    }}
                  >
                    {t("clear_filters")}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>


      </Tabs>
    </div>
  )
}
