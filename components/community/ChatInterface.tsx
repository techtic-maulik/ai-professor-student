"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useTranslation } from "react-i18next"
import { MessageSquare, Send, Trash2, Circle } from "lucide-react"
import { formatChatTime, formatChatDate, shouldShowDateSeparator } from "@/lib/utils"
import { getAvatarUrl } from "@/lib/avatar-utils"
import { ChatMessage, Conversation } from "@/services/chat.service"

interface ChatInterfaceProps {
  selectedConversation: Conversation | null
  messages: ChatMessage[]
  onSendMessage: (message: string) => void
  onDeleteMessage: (messageId: string) => void
  onTyping: (isTyping: boolean) => void
  currentUser: { id: string; role: string } | null
  onlineUsers: Set<string>
  typingUsers: Set<string>
  isLoading?: boolean
  locale: string
  isConnected?: boolean
}

export function ChatInterface(props: ChatInterfaceProps) {

  const { t } = useTranslation()
  const [newMessage, setNewMessage] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [props.messages])

  const handleSendMessage = () => {
    if (newMessage.trim() && props.selectedConversation) {
      props.onSendMessage(newMessage.trim())
      setNewMessage("")
      // Stop typing when message is sent
      handleTypingStop()
    }
  }

      // Handle typing events - only show when actively typing
  const [isActivelyTyping, setIsActivelyTyping] = useState(false)
  let typingTimeout: NodeJS.Timeout | undefined

  const handleTypingStart = () => {
    setIsActivelyTyping(true)
    props.onTyping(true)

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout)
    }

    // Stop typing after 2 seconds of no input
    typingTimeout = setTimeout(() => {
      setIsActivelyTyping(false)
      props.onTyping(false)
    }, 2000)
  }

  const handleTypingStop = () => {
    setIsActivelyTyping(false)
    props.onTyping(false)
    if (typingTimeout) {
      clearTimeout(typingTimeout)
    }
  }

  // Handle typing on input change
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setNewMessage(value)

    if (value.trim()) {
      handleTypingStart()
    } else {
      handleTypingStop()
    }
  }



  if (!props.selectedConversation) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <div className="text-center">
          <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">{t('community.select_conversation')}</h3>
          <p className="text-gray-500">{t('community.choose_discussion')}</p>
        </div>
      </div>
    )
  }

  return (

    <div className="flex flex-col h-[600px]">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center space-x-3">
          <Avatar>
            <AvatarImage
              src={
                props.selectedConversation.conversation_user?.profile_pic
                  ? process.env.NEXT_PUBLIC_NODE_ENV === "production"? props.selectedConversation.conversation_user.profile_pic : `${process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ai-professor.websitetestingbox.com"}/${props.selectedConversation.conversation_user.profile_pic}`
                  : getAvatarUrl(props.selectedConversation.conversation_user?.first_name, props.selectedConversation.conversation_user?.last_name) || "/placeholder.svg"
              }
            />
            <AvatarFallback>
              {props.selectedConversation.conversation_user.first_name?.[0] || 'U'}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold">
              {props.selectedConversation.conversation_user.first_name && props.selectedConversation.conversation_user.last_name
                ? `${props.selectedConversation.conversation_user.first_name} ${props.selectedConversation.conversation_user.last_name}`
                : props.selectedConversation.conversation_user.email}
            </h3>

          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="capitalize">
            {t(`community.roles.${props.selectedConversation.conversation_user_role.toLowerCase()}`)}
          </Badge>

        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {props.messages.map((message) => {
            const isOwnMessage = message.sender_id === props.currentUser?.id

            return (
              <div key={message._id} className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs lg:max-w-md ${isOwnMessage ? 'order-2' : 'order-1'}`}>
                  <div className={`rounded-lg px-4 py-2 ${
                    isOwnMessage
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}>
                    <p className="text-sm">{message.message}</p>
                    <div className={`flex items-center justify-between mt-1 ${
                      isOwnMessage ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      <span className="text-xs">{formatChatTime(message.created_at)}</span>
                      {/* <div className="flex items-center space-x-2">
                        {isOwnMessage && (
                          <>
                            <button
                              onClick={() => props.onDeleteMessage(message._id)}
                              className="hover:text-white"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div> */}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
                     {/* Dummy div for auto-scroll */}
           <div ref={messagesEndRef} />

                                  {/* Typing indicator */}
           {props.typingUsers.has(props.selectedConversation.conversation_user._id) && (
             <div className="flex justify-start">
               <div className="max-w-xs lg:max-w-md order-1">
                 <div className="rounded-lg px-4 py-2 bg-gray-100 text-gray-900">
                   <div className="flex items-center space-x-1">
                     <div className="flex space-x-1">
                       <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                       <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                       <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                     </div>
                     <span className="text-xs text-gray-500 ml-2">
                       {props.selectedConversation.conversation_user.first_name || props.selectedConversation.conversation_user.email} {t('community.typing_indicator')}
                     </span>
                   </div>
                 </div>
               </div>
             </div>
           )}
         </div>
       </ScrollArea>

      {/* Message Input */}
      <div className="p-4 border-t">
        <div className="flex space-x-2">
                     <Textarea
             placeholder={t('community.type_message')}
             value={newMessage}
             onChange={handleInputChange}
             onKeyPress={(e) => {
               if (e.key === 'Enter' && !e.shiftKey) {
                 e.preventDefault()
                 handleSendMessage()
               }
             }}
             onBlur={() => {
               // Stop typing when textarea loses focus
               handleTypingStop()
             }}
             onFocus={() => {
               // Start typing when textarea gains focus and has content
               if (newMessage.trim()) {
                 handleTypingStart()
               }
             }}

             className="min-h-[60px] max-h-32 resize-none"
             rows={1}
           />
          <Button
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="self-end"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}