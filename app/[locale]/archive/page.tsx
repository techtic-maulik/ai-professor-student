"use client"

import { useState, useMemo } from "react"
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Archive,
  Search,
  Download,
  Calendar,
  FileText,
  MessageSquare,
  Video,
  Mail,
  Folder,
  Star,
  Share2,
  Eye,
} from "lucide-react"

interface ArchivedItem {
  id: string
  title: string
  description?: string
  type: "message" | "file" | "meeting" | "discussion" | "email" | "document"
  date: string
  size?: string
  participants?: string[]
  author?: {
    name: string
    avatar: string
    role: string
  }
  category: string
  tags: string[]
  isStarred: boolean
  downloadUrl?: string
  viewUrl?: string
  thumbnail?: string
}

const archivedItems: ArchivedItem[] = [
  {
    id: "1",
    title: "Cognitive Psychology Study Notes - Week 5",
    description: "Comprehensive notes covering memory, attention, and cognitive processes from week 5 lectures.",
    type: "file",
    date: "2024-01-10",
    size: "2.4 MB",
    author: {
      name: "Dr. Michael Chen",
      avatar: "/placeholder.svg?height=32&width=32",
      role: "Professor",
    },
    category: "Cognitive Psychology",
    tags: ["notes", "memory", "attention", "week-5"],
    isStarred: true,
    downloadUrl: "/downloads/cognitive-notes-week5.pdf",
    thumbnail: "/placeholder.svg?height=100&width=100",
  },
  {
    id: "2",
    title: "Discussion: CBT Techniques Implementation",
    description:
      "Detailed discussion thread about implementing Cognitive Behavioral Therapy techniques in clinical practice.",
    type: "discussion",
    date: "2024-01-08",
    participants: ["Dr. Sarah Johnson", "Sarah Chen", "Mike Rodriguez", "Emily Watson"],
    author: {
      name: "Dr. Sarah Johnson",
      avatar: "/placeholder.svg?height=32&width=32",
      role: "Professor",
    },
    category: "Clinical Psychology",
    tags: ["CBT", "therapy", "clinical-practice", "discussion"],
    isStarred: false,
    viewUrl: "/discussions/cbt-techniques-implementation",
  },
  {
    id: "3",
    title: "Research Methods Workshop Recording",
    description: "Complete recording of the 3-hour workshop on statistical analysis and research design using SPSS.",
    type: "meeting",
    date: "2024-01-05",
    size: "1.2 GB",
    participants: ["Dr. Lisa Thompson", "Multiple Students"],
    author: {
      name: "Dr. Lisa Thompson",
      avatar: "/placeholder.svg?height=32&width=32",
      role: "Professor",
    },
    category: "Research Methods",
    tags: ["workshop", "statistics", "SPSS", "recording"],
    isStarred: true,
    downloadUrl: "/downloads/research-methods-workshop.mp4",
    viewUrl: "/meetings/research-methods-workshop",
  },
  {
    id: "4",
    title: "Assignment Feedback - Developmental Psychology Essay",
    description: "Detailed feedback on your developmental psychology essay with suggestions for improvement.",
    type: "message",
    date: "2024-01-03",
    author: {
      name: "Dr. Robert Kim",
      avatar: "/placeholder.svg?height=32&width=32",
      role: "Professor",
    },
    category: "Developmental Psychology",
    tags: ["feedback", "assignment", "essay", "developmental"],
    isStarred: false,
    viewUrl: "/messages/assignment-feedback-dev-psych",
  },
  {
    id: "5",
    title: "Research Paper: Memory and Aging",
    description: "Peer-reviewed research paper on the relationship between memory function and aging processes.",
    type: "document",
    date: "2023-12-28",
    size: "856 KB",
    author: {
      name: "Dr. Emily Rodriguez",
      avatar: "/placeholder.svg?height=32&width=32",
      role: "Professor",
    },
    category: "Cognitive Psychology",
    tags: ["research", "memory", "aging", "paper"],
    isStarred: true,
    downloadUrl: "/downloads/memory-aging-research.pdf",
    thumbnail: "/placeholder.svg?height=100&width=100",
  },
  {
    id: "6",
    title: "Email: Thesis Proposal Approval",
    description: "Official approval email for your thesis proposal with next steps and timeline.",
    type: "email",
    date: "2023-12-20",
    author: {
      name: "Dr. Michael Rodriguez",
      avatar: "/placeholder.svg?height=32&width=32",
      role: "Professor",
    },
    category: "Research Supervision",
    tags: ["thesis", "approval", "proposal", "email"],
    isStarred: true,
    viewUrl: "/emails/thesis-proposal-approval",
  },
]

export default function ArchivePage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedType, setSelectedType] = useState("All")
  const [sortBy, setSortBy] = useState("date")
  const [showStarredOnly, setShowStarredOnly] = useState(false)

  const categories = [
    "All",
    "Clinical Psychology",
    "Cognitive Psychology",
    "Developmental Psychology",
    "Research Methods",
    "Research Supervision",
    "Social Psychology",
  ]

  const types = ["All", "Message", "File", "Meeting", "Discussion", "Email", "Document"]

  const filteredItems = useMemo(() => {
    const filtered = archivedItems.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        item.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory
      const matchesType = selectedType === "All" || item.type.toLowerCase() === selectedType.toLowerCase()
      const matchesStarred = !showStarredOnly || item.isStarred

      return matchesSearch && matchesCategory && matchesType && matchesStarred
    })

    // Sort items
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "date":
          return new Date(b.date).getTime() - new Date(a.date).getTime()
        case "title":
          return a.title.localeCompare(b.title)
        case "size":
          const sizeA = a.size ? Number.parseFloat(a.size) : 0
          const sizeB = b.size ? Number.parseFloat(b.size) : 0
          return sizeB - sizeA
        case "type":
          return a.type.localeCompare(b.type)
        default:
          return 0
      }
    })

    return filtered
  }, [searchTerm, selectedCategory, selectedType, sortBy, showStarredOnly])

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "message":
        return <MessageSquare className="h-5 w-5 text-blue-600" />
      case "file":
        return <FileText className="h-5 w-5 text-green-600" />
      case "meeting":
        return <Video className="h-5 w-5 text-purple-600" />
      case "discussion":
        return <MessageSquare className="h-5 w-5 text-orange-600" />
      case "email":
        return <Mail className="h-5 w-5 text-red-600" />
      case "document":
        return <FileText className="h-5 w-5 text-gray-600" />
      default:
        return <Folder className="h-5 w-5 text-gray-600" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "message":
        return "bg-blue-100 text-blue-800"
      case "file":
        return "bg-green-100 text-green-800"
      case "meeting":
        return "bg-purple-100 text-purple-800"
      case "discussion":
        return "bg-orange-100 text-orange-800"
      case "email":
        return "bg-red-100 text-red-800"
      case "document":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleStarToggle = (itemId: string) => {
    // In a real app, this would update the backend
    console.log(`Toggle star for item ${itemId}`)
  }

  const handleDownload = (item: ArchivedItem) => {
    if (item.downloadUrl) {
      // In a real app, this would trigger the download
      console.log(`Download ${item.title}`)
    }
  }

  const handleView = (item: ArchivedItem) => {
    if (item.viewUrl) {
      // In a real app, this would navigate to the item
      console.log(`View ${item.title}`)
    }
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Archive className="h-8 w-8 text-blue-600" />
            {t("archive.communication_archive")}
          </h1>
          <p className="text-muted-foreground">
            {t("archive.access_complete_history")}
          </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Archive className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">{archivedItems.length}</p>
                <p className="text-sm text-gray-600">{t("archive.total_items")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Star className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-2xl font-bold">{archivedItems.filter((item) => item.isStarred).length}</p>
                <p className="text-sm text-gray-600">{t("archive.starred_items")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">
                  {archivedItems.filter((item) => item.type === "file" || item.type === "document").length}
                </p>
                <p className="text-sm text-gray-600">{t("archive.files_documents")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Video className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-2xl font-bold">{archivedItems.filter((item) => item.type === "meeting").length}</p>
                <p className="text-sm text-gray-600">{t("archive.meeting_recordings")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Archive Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4 md:items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                  <Input
                    placeholder={t("archive.search_archive")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
              </div>
            </div>
            <div className="flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
                              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder={t("archive.category")} />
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
                    <SelectValue placeholder={t("archive.type")} />
                  </SelectTrigger>
                  <SelectContent>
                    {types.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-full md:w-32">
                    <SelectValue placeholder={t("archive.sort_by")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">{t("archive.date")}</SelectItem>
                    <SelectItem value="title">{t("archive.title")}</SelectItem>
                    <SelectItem value="size">{t("archive.size")}</SelectItem>
                    <SelectItem value="type">{t("archive.type")}</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant={showStarredOnly ? "default" : "outline"}
                  onClick={() => setShowStarredOnly(!showStarredOnly)}
                  className="flex items-center gap-2"
                >
                  <Star className={`h-4 w-4 ${showStarredOnly ? "fill-current" : ""}`} />
                  {t("archive.starred")}
                </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Archive Items */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-600">
              {t("archive.showing_items", { count: filteredItems.length, total: archivedItems.length })}
            </p>
        </div>

        {filteredItems.map((item) => (
          <Card key={item.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  {item.thumbnail ? (
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                      <img
                        src={item.thumbnail || "/placeholder.svg"}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                      {getTypeIcon(item.type)}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-semibold text-lg hover:text-blue-600 cursor-pointer line-clamp-1">
                          {item.title}
                        </h3>
                        {item.isStarred && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                      </div>
                      {item.description && <p className="text-gray-600 mb-2 line-clamp-2">{item.description}</p>}
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <Badge className={getTypeColor(item.type)}>{item.type}</Badge>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                    {item.author && (
                      <div className="flex items-center space-x-1">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={item.author.avatar || "/placeholder.svg"} />
                          <AvatarFallback>{item.author.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span>{item.author.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {item.author.role}
                        </Badge>
                      </div>
                    )}
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-4 w-4" />
                      <span>{item.date}</span>
                    </span>
                    {item.size && (
                      <span className="flex items-center space-x-1">
                        <FileText className="h-4 w-4" />
                        <span>{item.size}</span>
                      </span>
                    )}
                    {item.participants && <span>{item.participants.length} {t("archive.participants")}</span>}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap gap-1">
                      <Badge variant="outline">{item.category}</Badge>
                      {item.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          #{tag}
                        </Badge>
                      ))}
                      {item.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{item.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStarToggle(item.id)}
                        className="flex items-center space-x-1"
                      >
                        <Star className={`h-4 w-4 ${item.isStarred ? "fill-current text-yellow-500" : ""}`} />
                      </Button>
                      {item.viewUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleView(item)}
                          className="flex items-center space-x-1"
                        >
                          <Eye className="h-4 w-4" />
                          <span>{t("archive.view")}</span>
                        </Button>
                      )}
                      {item.downloadUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownload(item)}
                          className="flex items-center space-x-1"
                        >
                          <Download className="h-4 w-4" />
                          <span>{t("archive.download")}</span>
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="flex items-center space-x-1">
                        <Share2 className="h-4 w-4" />
                        <span>{t("archive.share")}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredItems.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center">
              <Archive className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{t("archive.no_items_found")}</h3>
              <p className="text-gray-600 mb-4">{t("archive.try_adjusting_search")}</p>
              <Button
                onClick={() => {
                  setSearchTerm("")
                  setSelectedCategory("All")
                  setSelectedType("All")
                  setShowStarredOnly(false)
                }}
              >
                {t("archive.clear_filters")}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
