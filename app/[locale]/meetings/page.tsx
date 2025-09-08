"use client"

import { useState, useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Video, Calendar, Clock, Users, Search, Plus, Play, Download, LinkIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { useParams } from "next/navigation"

interface Meeting {
  id: string
  title: string
  description: string
  host: {
    name: string
    avatar: string
    role: string
  }
  date: string
  time: string
  duration: string
  attendees: {
    name: string
    avatar: string
    status: "joined" | "invited" | "declined"
  }[]
  maxAttendees: number
  status: "upcoming" | "live" | "completed" | "cancelled"
  type: "office-hours" | "study-group" | "lecture" | "workshop" | "one-on-one"
  meetingLink?: string
  recordingAvailable?: boolean
  isRecurring: boolean
  category: string
  tags: string[]
}

const meetings: Meeting[] = [
  {
    id: "1",
    title: "Weekly Office Hours - Clinical Psychology",
    description:
      "Open office hours for discussing clinical psychology concepts, case studies, and assignment questions.",
    host: {
      name: "Dr. Sarah Johnson",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "Professor",
    },
    date: "2024-01-15",
    time: "2:00 PM",
    duration: "2 hours",
    attendees: [
      { name: "Sarah Chen", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
      { name: "Mike Rodriguez", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
      { name: "Emily Watson", avatar: "/placeholder.svg?height=32&width=32", status: "invited" },
      { name: "Alex Kim", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
    ],
    maxAttendees: 15,
    status: "upcoming",
    type: "office-hours",
    meetingLink: "https://meet.example.com/office-hours-johnson",
    isRecurring: true,
    category: "Clinical Psychology",
    tags: ["office-hours", "clinical", "Q&A"],
  },
  {
    id: "2",
    title: "Cognitive Psychology Study Group",
    description:
      "Collaborative study session focusing on memory, attention, and cognitive processes. Bring your notes and questions!",
    host: {
      name: "Mike Chen",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "Student",
    },
    date: "2024-01-14",
    time: "7:00 PM",
    duration: "1.5 hours",
    attendees: [
      { name: "Sarah Wilson", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
      { name: "David Park", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
      { name: "Lisa Thompson", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
      { name: "James Miller", avatar: "/placeholder.svg?height=32&width=32", status: "invited" },
      { name: "Anna Garcia", avatar: "/placeholder.svg?height=32&width=32", status: "joined" },
    ],
    maxAttendees: 12,
    status: "live",
    type: "study-group",
    meetingLink: "https://meet.example.com/study-group-cognitive",
    isRecurring: false,
    category: "Cognitive Psychology",
    tags: ["study-group", "cognitive", "memory"],
  },
  {
    id: "3",
    title: "Research Methods Workshop",
    description:
      "Interactive workshop on statistical analysis and research design. We'll cover SPSS basics and experimental methodology.",
    host: {
      name: "Dr. Lisa Thompson",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "Professor",
    },
    date: "2024-01-12",
    time: "10:00 AM",
    duration: "3 hours",
    attendees: [{ name: "Multiple Students", avatar: "/placeholder.svg?height=32&width=32", status: "joined" }],
    maxAttendees: 30,
    status: "completed",
    type: "workshop",
    recordingAvailable: true,
    isRecurring: false,
    category: "Research Methods",
    tags: ["workshop", "statistics", "SPSS"],
  },
  {
    id: "4",
    title: "One-on-One Consultation - Thesis Discussion",
    description: "Individual meeting to discuss thesis proposal, methodology, and research direction.",
    host: {
      name: "Dr. Michael Rodriguez",
      avatar: "/placeholder.svg?height=40&width=40",
      role: "Professor",
    },
    date: "2024-01-16",
    time: "3:30 PM",
    duration: "45 minutes",
    attendees: [{ name: "Emily Watson", avatar: "/placeholder.svg?height=32&width=32", status: "invited" }],
    maxAttendees: 2,
    status: "upcoming",
    type: "one-on-one",
    meetingLink: "https://meet.example.com/consultation-rodriguez",
    isRecurring: false,
    category: "Research Supervision",
    tags: ["thesis", "consultation", "research"],
  },
]

export default function MeetingsPage() {
  const { t } = useTranslation()
  const params = useParams()
  const locale = params.locale as string
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedType, setSelectedType] = useState("All")
  const [selectedStatus, setSelectedStatus] = useState("All")
  const [sortBy, setSortBy] = useState("date")

  const categories = [
    "All",
    "Clinical Psychology",
    "Cognitive Psychology",
    "Research Methods",
    "Developmental Psychology",
    "Social Psychology",
    "Research Supervision",
  ]

  const types = ["All", "Office Hours", "Study Group", "Lecture", "Workshop", "One-on-One"]
  const statuses = ["All", "Upcoming", "Live", "Completed", "Cancelled"]

  const filteredMeetings = useMemo(() => {
    const filtered = meetings.filter((meeting) => {
      const matchesSearch =
        meeting.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        meeting.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        meeting.host.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        meeting.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesCategory = selectedCategory === "All" || meeting.category === selectedCategory
      const matchesType =
        selectedType === "All" || meeting.type.replace("-", " ").toLowerCase() === selectedType.toLowerCase()
      const matchesStatus = selectedStatus === "All" || meeting.status.toLowerCase() === selectedStatus.toLowerCase()

      return matchesSearch && matchesCategory && matchesType && matchesStatus
    })

    // Sort meetings
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "date":
          return new Date(a.date + " " + a.time).getTime() - new Date(b.date + " " + b.time).getTime()
        case "title":
          return a.title.localeCompare(b.title)
        case "attendees":
          return b.attendees.length - a.attendees.length
        default:
          return 0
      }
    })

    return filtered
  }, [searchTerm, selectedCategory, selectedType, selectedStatus, sortBy])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "upcoming":
        return "bg-blue-100 text-blue-800"
      case "live":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-gray-100 text-gray-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "office-hours":
        return "🏢"
      case "study-group":
        return "📚"
      case "lecture":
        return "🎓"
      case "workshop":
        return "🔧"
      case "one-on-one":
        return "👥"
      default:
        return "📹"
    }
  }

  const liveMeeting = meetings.find((m) => m.status === "live")

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Video className="h-8 w-8 text-blue-600" />
          {t('meetings.video_meetings')}
        </h1>
        <p className="text-muted-foreground">
          {t('meetings.join_meetings_description')}
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">{meetings.filter((m) => m.status === "upcoming").length}</p>
                <p className="text-sm text-gray-600">Upcoming Meetings</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Play className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{meetings.filter((m) => m.status === "live").length}</p>
                <p className="text-sm text-gray-600">Live Now</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-2xl font-bold">
                  {meetings.reduce((acc, m) => acc + m.attendees.filter((a) => a.status === "joined").length, 0)}
                </p>
                <p className="text-sm text-gray-600">Total Participants</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Download className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-2xl font-bold">{meetings.filter((m) => m.recordingAvailable).length}</p>
                <p className="text-sm text-gray-600">Recordings Available</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Meeting Alert */}
      {liveMeeting && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-semibold text-green-800">LIVE NOW</span>
                </div>
                <div>
                  <h3 className="font-semibold">{liveMeeting.title}</h3>
                  <p className="text-sm text-gray-600">
                    Hosted by {liveMeeting.host.name} •{" "}
                    {liveMeeting.attendees.filter((a) => a.status === "joined").length} participants
                  </p>
                </div>
              </div>
              <Button className="bg-green-600 hover:bg-green-700">
                <Video className="h-4 w-4 mr-2" />
                Join Meeting
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Meeting Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4 md:items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search meetings, hosts, or topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Category" />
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
                  <SelectValue placeholder="Type" />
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
                  <SelectValue placeholder="Status" />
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
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="attendees">Attendees</SelectItem>
                </SelectContent>
              </Select>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Schedule Meeting
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Meetings List */}
      <div className="space-y-4">
        {filteredMeetings.map((meeting) => (
          <Card key={meeting.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className="text-3xl">{getTypeIcon(meeting.type)}</div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="font-semibold text-lg">{meeting.title}</h3>
                      <Badge className={getStatusColor(meeting.status)}>{meeting.status}</Badge>
                      {meeting.isRecurring && (
                        <Badge variant="outline" className="text-xs">
                          Recurring
                        </Badge>
                      )}
                    </div>
                    <p className="text-gray-600 mb-3 line-clamp-2">{meeting.description}</p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                      <div className="flex items-center space-x-1">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={meeting.host.avatar || "/placeholder.svg"} />
                          <AvatarFallback>{meeting.host.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span>{meeting.host.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {meeting.host.role}
                        </Badge>
                      </div>
                      <span className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{meeting.date}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{meeting.time}</span>
                      </span>
                      <span>Duration: {meeting.duration}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline">{meeting.category}</Badge>
                        <Badge variant="outline" className="capitalize">
                          {meeting.type.replace("-", " ")}
                        </Badge>
                        {meeting.tags.slice(0, 2).map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex -space-x-2">
                          {meeting.attendees.slice(0, 3).map((attendee, index) => (
                            <Avatar key={index} className="h-6 w-6 border-2 border-white">
                              <AvatarImage src={attendee.avatar || "/placeholder.svg"} />
                              <AvatarFallback>{attendee.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                          ))}
                          {meeting.attendees.length > 3 && (
                            <div className="h-6 w-6 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-xs">
                              +{meeting.attendees.length - 3}
                            </div>
                          )}
                        </div>
                        <span className="text-sm text-gray-500">
                          {meeting.attendees.filter((a) => a.status === "joined").length}/{meeting.maxAttendees}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col space-y-2 ml-4">
                  {meeting.status === "upcoming" && (
                    <Button size="sm">
                      <Calendar className="h-4 w-4 mr-2" />
                      Join Meeting
                    </Button>
                  )}
                  {meeting.status === "live" && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700">
                      <Video className="h-4 w-4 mr-2" />
                      Join Now
                    </Button>
                  )}
                  {meeting.status === "completed" && meeting.recordingAvailable && (
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      View Recording
                    </Button>
                  )}
                  <Button variant="outline" size="sm">
                    <LinkIcon className="h-4 w-4 mr-2" />
                    Copy Link
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredMeetings.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center">
              <Video className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No meetings found</h3>
              <p className="text-gray-600 mb-4">Try adjusting your search criteria or filters to find more meetings.</p>
              <Button
                onClick={() => {
                  setSearchTerm("")
                  setSelectedCategory("All")
                  setSelectedType("All")
                  setSelectedStatus("All")
                }}
              >
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
