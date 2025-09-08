"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { communityService } from "@/services/community.service"
import { X } from "lucide-react"

interface User {
  id: string
  name: string
  email: string
  role: string
  image?: string | null
  mention_text: string
  display_name: string
  search_text: string
}

interface MentionInputProps {
  value: string
  onChange: (value: string, mentions: string[]) => void
  placeholder?: string
  rows?: number
  className?: string
}

export function MentionInput({
  value,
  onChange,
  placeholder = "Write your content...",
  rows = 6,
  className = ""
}: MentionInputProps) {
  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [showMentions, setShowMentions] = useState(false)
  const [mentionIndex, setMentionIndex] = useState(-1)
  const [cursorPosition, setCursorPosition] = useState(0)
  const [mentions, setMentions] = useState<string[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const mentionsRef = useRef<HTMLDivElement>(null)

  // Load users on component mount
  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const usersData = await communityService.getMentions()
      console.log('Users data received:', usersData)
      // Extract the members array from the API response
      const members = usersData?.members || []
      console.log('Members extracted:', members)
      setUsers(members)
    } catch (error) {
      console.error('Failed to load users:', error)
      // Set empty array on error
      setUsers([])
    }
  }

  // Handle textarea change
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value
    const cursorPos = e.target.selectionStart || 0
    setCursorPosition(cursorPos)

    // Check for @ symbol
    const beforeCursor = newValue.slice(0, cursorPos)
    const atIndex = beforeCursor.lastIndexOf('@')

        if (atIndex !== -1 && atIndex < cursorPos) {
      const query = beforeCursor.slice(atIndex + 1).toLowerCase()
      console.log('Query:', query, 'Users count:', users.length)

      let filtered: User[] = []
      if (Array.isArray(users)) {
        if (query === '') {
          // Show all users when just @ is typed
          filtered = users.slice(0, 10) // Limit to first 10 users
        } else {
          // Filter users based on query
          filtered = users.filter(user =>
            user.name.toLowerCase().includes(query) ||
            user.email.toLowerCase().includes(query) ||
            (user.search_text && user.search_text.toLowerCase().includes(query))
          )
        }
      }

      console.log('Filtered users:', filtered)

      if (filtered.length > 0) {
        setFilteredUsers(filtered)
        setShowMentions(true)
        setMentionIndex(0)
      } else {
        setShowMentions(false)
      }
    } else {
      setShowMentions(false)
    }

    // Extract mentions from the text and map to emails
    const mentionRegex = /@(\w+)/g
    const foundMentions: string[] = []
    let match
    while ((match = mentionRegex.exec(newValue)) !== null) {
      const mentionedName = match[1]
      // Find the user by name and get their email
      const user = users.find(u => u.name.toLowerCase().includes(mentionedName.toLowerCase()))
      if (user) {
        foundMentions.push(user.email)
      } else {
        // If user not found, keep the name as fallback
        foundMentions.push(mentionedName)
      }
    }
    setMentions(foundMentions)

    onChange(newValue, foundMentions)
  }

  // Handle key navigation in mentions dropdown
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showMentions) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setMentionIndex(prev => (prev + 1) % filteredUsers.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setMentionIndex(prev => (prev - 1 + filteredUsers.length) % filteredUsers.length)
    } else if (e.key === 'Enter' && showMentions) {
      e.preventDefault()
      selectUser(filteredUsers[mentionIndex])
    } else if (e.key === 'Escape') {
      setShowMentions(false)
    }
  }

  // Select a user from the mentions dropdown
  const selectUser = (user: User) => {
    if (!textareaRef.current) return

    const beforeCursor = value.slice(0, cursorPosition)
    const afterCursor = value.slice(cursorPosition)
    const atIndex = beforeCursor.lastIndexOf('@')

    if (atIndex !== -1) {
      // Display the user's name in the input
      const displayText = `@${user.name}`
      const newValue = beforeCursor.slice(0, atIndex) + displayText + ' ' + afterCursor
      const newCursorPos = atIndex + displayText.length + 1 // +1 for space

      // Add the user's email to the mentions array
      onChange(newValue, [...mentions, user.email])
      setShowMentions(false)

      // Set cursor position after the mention
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.setSelectionRange(newCursorPos, newCursorPos)
          textareaRef.current.focus()
        }
      }, 0)
    }
  }

  // Handle click outside to close mentions dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mentionsRef.current && !mentionsRef.current.contains(event.target as Node)) {
        setShowMentions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={rows}
        className={className}
      />

      {/* Mentions Dropdown */}
      {showMentions && (
        <div
          ref={mentionsRef}
          className="absolute z-50 w-64 max-h-48 overflow-y-auto bg-white border border-gray-200 rounded-md shadow-lg mt-1"
        >
                     {filteredUsers.map((user, index) => (
             <div
               key={user.id}
               className={`flex items-center space-x-2 p-2 cursor-pointer hover:bg-gray-100 ${
                 index === mentionIndex ? 'bg-blue-50' : ''
               }`}
               onClick={() => selectUser(user)}
             >
               <Avatar className="w-6 h-6">
                 <AvatarImage src={user.image || "/placeholder.svg"} />
                 <AvatarFallback className="text-xs">
                   {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                 </AvatarFallback>
               </Avatar>
                               <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">
                    { user.name}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {user.role}
                  </div>
                </div>
               <Badge variant="outline" className="text-xs">
                 {user.role}
               </Badge>
             </div>
           ))}
        </div>
      )}


    </div>
  )
}
