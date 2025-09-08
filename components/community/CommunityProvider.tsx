"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams, useParams } from "next/navigation";
import { io, Socket } from "socket.io-client";
import {
  formatChatTime,
  formatChatDate,
  shouldShowDateSeparator,
} from "@/lib/utils";
import {
  ChatService,
  ChatWebSocketService,
  ChatMessage,
  Conversation,
  User,
} from "@/services/chat.service";

interface CommunityContextType {
  // State
  activeTab: string;
  searchTerm: string;
  selectedCategory: string;
  sortBy: string;
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  messages: ChatMessage[];
  isLoading: boolean;
  currentUser: { id: string; role: string } | null;
  onlineUsers: Set<string>;
  typingUsers: Set<string>;
  isConnected: boolean;
  userSearchTerm: string;
  selectedUserRole: string;
  availableUsers: User[];
  isSearchingUsers: boolean;
  wsService: ChatWebSocketService | null


  // Actions
  setActiveTab: (tab: string) => void;
  setSearchTerm: (term: string) => void;
  setSelectedCategory: (category: string) => void;
  setSortBy: (sort: string) => void;
  handleSendMessage: (message: string) => void;
  handleDeleteMessage: (messageId: string) => void;
  handleTyping: (isTyping: boolean) => void;
  handleConversationSelect: (conversation: Conversation) => void;
  handleUserSelect: (user: User) => void;
  setUserSearchTerm: (term: string) => void;
  setSelectedUserRole: (role: string) => void;
  requestOnlineStatus: (userIds: string[]) => void;
  debouncedSearchUsers: (searchTerm: string) => void;

  // Configuration
  userRole: "STUDENT" | "PROFESSOR";
  allowedRoles: string[];
  showForum: boolean;
  showChat: boolean;
  showUserManagement: boolean;
}

const CommunityContext = createContext<CommunityContextType | undefined>(
  undefined
);

interface CommunityProviderProps {
  children: React.ReactNode;
  userRole: "STUDENT" | "PROFESSOR";
  allowedRoles?: string[];
  showForum?: boolean;
  showChat?: boolean;
  showUserManagement?: boolean;
  initialTab?: string;
}

export function CommunityProvider({
  children,
  userRole,
  allowedRoles = ["STUDENT", "PROFESSOR"],
  showForum = true,
  showChat = true,
  showUserManagement = false,
  initialTab = "forum",
}: CommunityProviderProps) {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const locale = useParams().locale as string;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  // Chat state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatService, setChatService] = useState<ChatService | null>(null);
  const [wsService, setWsService] = useState<ChatWebSocketService | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    role: string;
  } | null>(null);

  // User selection state
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [selectedUserRole, setSelectedUserRole] = useState<string>(userRole);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(
    null
  );
  const [searchAbortController, setSearchAbortController] =
    useState<AbortController | null>(null);

  // Online status and unread counts
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  // Typing indicators
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

  // Refs to get current values in WebSocket handlers
  const currentUserRef = useRef<{ id: string; role: string } | null>(null);
  const selectedConversationRef = useRef<Conversation | null>(null);
  // Update refs when values change
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  // Periodically refresh online status
  useEffect(() => {
    if (conversations.length > 0 && wsService) {
      // const interval = setInterval(() => {
      // }, 30000); // Refresh every 30 seconds
      const userIds = conversations.map((conv) => conv.conversation_user._id);
      requestOnlineStatus(userIds);

      // return () => clearInterval(interval);
    }
  }, [conversations, wsService]);

  // Search users when conversations are empty or search term changes
  useEffect(() => {
    if (conversations.length === 0 || userSearchTerm.trim()) {
      debouncedSearchUsers(userSearchTerm);
    } else {
      setAvailableUsers([]);
    }
  }, [userSearchTerm, conversations.length]);

  // Cleanup function to abort pending requests on unmount
  useEffect(() => {
    return () => {
      if (searchAbortController) {
        searchAbortController.abort();
      }
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchAbortController, searchTimeout]);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && tab !== activeTab) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Initialize chat services
  useEffect(() => {
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");

    let wsServiceInstance: ChatWebSocketService | null = null;

    if (token) {
      const chatServiceInstance = new ChatService();
      wsServiceInstance = new ChatWebSocketService(token);

      setChatService(chatServiceInstance);
      setWsService(wsServiceInstance);

      // Get current user info from token
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));

        // Try different possible field names
        const possibleUserIdFields = [
          "userId",
          "sub",
          "id",
          "user_id",
          "user_id",
          "user",
        ];
        const possibleRoleFields = [
          "role",
          "userRole",
          "user_role",
          "userRole",
        ];

        let userId = null;
        let userRole = null;

        // Find userId
        for (const field of possibleUserIdFields) {
          if (payload[field]) {
            userId = payload[field];
            break;
          }
        }

        // Find userRole
        for (const field of possibleRoleFields) {
          if (payload[field]) {
            userRole = payload[field];
            break;
          }
        }

        // Set defaults if not found
        if (!userId) {
          userId = "current_user";
        }
        if (!userRole) {
          userRole = userRole;
        }

        const userData = { id: userId, role: userRole };
        setCurrentUser(userData);
      } catch (error) {
        console.error("Failed to parse token:", error);
        const fallbackUser = { id: "current_user", role: userRole };
        setCurrentUser(fallbackUser);
      }

      wsServiceInstance.connect()
      .then(() => {
        setIsConnected(true)
      })
      .catch((error: any) => {
        console.error('Failed to connect to chat:', error)
      })

      // Set up WebSocket event handlers
      wsServiceInstance.on("NEW_MESSAGE", (message: ChatMessage) => {
        // CRITICAL FIX: Always add message to current messages if it's for the current user
        const isForCurrentUser =
          message.sender_id === currentUserRef.current?.id ||
          message.receiver_id === currentUserRef.current?.id;

        if (isForCurrentUser) {
          // Determine the other user in the conversation
          const otherUserId =
            message.sender_id === currentUserRef.current?.id
              ? message.receiver_id
              : message.sender_id;

          // Add message to current conversation if it matches
          if (
            selectedConversationRef.current?.conversation_user._id ===
            otherUserId
          ) {
            setMessages((prev) => {
              const exists = prev.some((msg) => msg._id === message._id);
              if (exists) {
                return prev;
              }
              return [...prev, message];
            });

            // Only mark as read if current user is the receiver and conversation is active
            if (
              wsServiceInstance &&
              message.receiver_id === currentUserRef.current?.id
            ) {
              wsServiceInstance.markAsRead(otherUserId);

              // Immediately update unread counts locally
              setUnreadCounts((prev) => ({
                ...prev,
                [otherUserId]: 0,
              }));

              setConversations((prev) => {
                const updated = [...prev];
                const conversationIndex = updated.findIndex(
                  (conv) => conv.conversation_user._id === otherUserId
                );

                if (conversationIndex !== -1) {
                  updated[conversationIndex] = {
                    ...updated[conversationIndex],
                    unread_count: 0,
                  };
                }

                return updated;
              });
            }
          }
        }

        // Update conversation list
        setConversations((prev) => {
          const updated = [...prev];
          const conversationIndex = updated.findIndex(
            (conv) =>
              conv.conversation_user._id === message.sender_id ||
              conv.conversation_user._id === message.receiver_id
          );

          if (conversationIndex !== -1) {
            // Don't increment unread count if this is the active conversation and current user is receiver
            const isActiveConversation =
              selectedConversationRef.current?.conversation_user._id ===
              (message.sender_id === currentUserRef.current?.id
                ? message.receiver_id
                : message.sender_id);

            const shouldIncrementUnread =
              !message.is_read &&
              message.receiver_id === currentUserRef.current?.id &&
              !isActiveConversation;

            updated[conversationIndex] = {
              ...updated[conversationIndex],
              last_message: {
                _id: message._id,
                message: message.message,
                created_at: message.created_at,
                is_read: message.is_read,
              },
              unread_count: shouldIncrementUnread
                ? updated[conversationIndex].unread_count + 1
                : updated[conversationIndex].unread_count,
            };
          }

          return updated;
        });

        // Update unread counts
        if (
          message.sender_id !== currentUserRef.current?.id &&
          message.receiver_id === currentUserRef.current?.id
        ) {
          // Don't increment if this is the currently active conversation
          const isActiveConversation =
            selectedConversationRef.current?.conversation_user._id ===
            message.sender_id;

          if (!isActiveConversation) {
            setUnreadCounts((prev) => ({
              ...prev,
              [message.sender_id]: (prev[message.sender_id] || 0) + 1,
            }));
            // REMOVED: Duplicate setConversations call here
            // setConversations((prev) => {
            //   const updated = [...prev];
            //   const conversationIndex = updated.findIndex(
            //     (conv) => conv.conversation_user._id === message.sender_id
            //   );

            //   if (conversationIndex !== -1) {
            //     updated[conversationIndex] = {
            //       ...updated[conversationIndex],
            //       unread_count: updated[conversationIndex].unread_count + 1,
            //     };
            //   }

            //   return updated;
            // });
          }
        }
      });

      wsServiceInstance.on("MESSAGE_SENT", (message: ChatMessage) => {
        setMessages((prev) => {
          const filtered = prev.filter((msg) => !msg._id.startsWith("temp_"));
          return [...filtered, message];
        });
      });

      wsServiceInstance.on("MESSAGE_DELETED", (data: any) => {
        setMessages((prev) =>
          prev.filter((msg) => msg._id !== data.message_id)
        );
      });

      wsServiceInstance.on("MESSAGES_READ", (data: any) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.sender_id === data.reader_id ? { ...msg, is_read: true } : msg
          )
        );

        if (data.reader_id) {
          setUnreadCounts((prev) => {
            const updated = {
              ...prev,
              [data.reader_id]: 0,
            };
            return updated;
          });

          setConversations((prev) => {
            const updated = [...prev];
            const conversationIndex = updated.findIndex(
              (conv) => conv.conversation_user._id === data.reader_id
            );

            if (conversationIndex !== -1) {
              updated[conversationIndex] = {
                ...updated[conversationIndex],
                unread_count: 0,
              };
            }

            return updated;
          });
        }
      });

      wsServiceInstance.on("USER_ONLINE", (data: any) => {
        const userId = data.user_id || data.userId || data.id || data.user?.id;
        if (userId) {
          setOnlineUsers((prev) => {
            const newSet = new Set(prev);
            newSet.add(userId);
            return newSet;
          });
        }
      });

      wsServiceInstance.on("USER_OFFLINE", (data: any) => {
        const userId = data.user_id || data.userId || data.id || data.user?.id;
        if (userId) {
          setOnlineUsers((prev) => {
            const newSet = new Set(prev);
            newSet.delete(userId);
            return newSet;
          });
        }
      });

      wsServiceInstance.on("disconnect", (data: any) => {
        setIsConnected(false);
        if (currentUserRef.current?.id) {
          setOnlineUsers((prev) => {
            const newSet = new Set(prev);
            newSet.delete(currentUserRef.current!.id);
            return newSet;
          });
        }

        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
          wsServiceInstance
            ?.reconnect()
            .then(() => {
              setIsConnected(true);
            })
            .catch((error) => {
              // Handle reconnection error silently
            });
        }, 5000);
      });

      wsServiceInstance.on("reconnect", (data: any) => {
        setIsConnected(true);
      });

      wsServiceInstance.on("USER_TYPING", (data: any) => {
        const userId =
          data.user_id ||
          data.userId ||
          data.id ||
          data.sender_id ||
          data.senderId;
        const isTyping = data.is_typing !== undefined ? data.is_typing : true;

        if (userId && userId !== currentUserRef.current?.id) {
          if (isTyping) {
            setTypingUsers((prev) => {
              const newSet = new Set(prev);
              newSet.add(userId);
              return newSet;
            });
          } else {
            setTypingUsers((prev) => {
              const newSet = new Set(prev);
              newSet.delete(userId);
              return newSet;
            });
          }
        }
      });

      wsServiceInstance.on('ONLINE_STATUS_RESPONSE', (data: any) => {
        const onlineStatus = data.online_status || {}

        // Update online users based on the response
        setOnlineUsers(prev => {
          const newSet = new Set(prev)

          // Add users who are online
          Object.entries(onlineStatus).forEach(([userId, isOnline]) => {
            if (isOnline) {
              newSet.add(userId)
            } else {
              newSet.delete(userId)
            }
          })

          return newSet
        })
      })

      // Load conversations
      loadConversations(chatServiceInstance);
    } else {
      setCurrentUser({ id: "current_user", role: userRole });
    }

    return () => {
      if (wsServiceInstance) {
        if (currentUserRef.current?.id) {
          wsServiceInstance.notifyOffline(currentUserRef.current.id);
        }
        wsServiceInstance.disconnect();
      }
    };
  }, [userRole]);

  const loadConversations = async (service: ChatService) => {
    try {
      setIsLoading(true);
      const result = await service.getConversations();
      setConversations(result.conversations);

      // Request online status for all conversation users
      if (result.conversations.length > 0) {
        const userIds = result.conversations.map(
          (conv) => conv.conversation_user._id
        );
        requestOnlineStatus(userIds);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMessages = async (userId: string) => {
    if (!chatService) return;

    try {
      setIsLoading(true);
      const result = await chatService.getMessages(userId);
      setMessages(result.messages.reverse());

      if (wsService) {
        wsService.markAsRead(userId);

        // Immediately update unread counts locally when switching conversations
        setUnreadCounts((prev) => ({
          ...prev,
          [userId]: 0,
        }));

        setConversations((prev) => {
          const updated = [...prev];
          const conversationIndex = updated.findIndex(
            (conv) => conv.conversation_user._id === userId
          );

          if (conversationIndex !== -1) {
            updated[conversationIndex] = {
              ...updated[conversationIndex],
              unread_count: 0,
            };
          }

          return updated;
        });
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = (message: string) => {
    if (!selectedConversation || !wsService) {
      return;
    }

    const senderId = currentUser?.id || "current_user";
    const senderRole = (currentUser?.role as any) || userRole;

    if (senderId === selectedConversation.conversation_user._id) {
      return;
    }

    const optimisticMessage: ChatMessage = {
      _id: `temp_${Date.now()}`,
      sender_id: senderId,
      receiver_id: selectedConversation.conversation_user._id,
      sender_role: senderRole,
      receiver_role: selectedConversation.conversation_user_role as any,
      message: message,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    wsService.sendMessage(
      selectedConversation.conversation_user._id,
      selectedConversation.conversation_user_role,
      message
    );
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!wsService) return;
    wsService.deleteMessage(messageId);
  };

  const handleTyping = (isTyping: boolean) => {
    if (!selectedConversation || !wsService) {
      return;
    }

    if (isTyping) {
      wsService.startTyping(selectedConversation.conversation_user._id);
    } else {
      wsService.stopTyping(selectedConversation.conversation_user._id);
    }
  };

  const handleConversationSelect = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    loadMessages(conversation.conversation_user._id);

    // Request online status for the selected user
    requestOnlineStatus([conversation.conversation_user._id]);
  };

  const handleUserSelect = (user: User) => {
    const existingConversation = conversations.find(
      (conv) => conv.conversation_user._id === user._id
    );

    if (existingConversation) {
      setSelectedConversation(existingConversation);
      loadMessages(user._id);
    } else {
      const newConversation: Conversation = {
        conversation_user: {
          _id: user._id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          role: user.role,
        },
        conversation_user_role: user.role,
        last_message: {
          _id: "",
          message: "",
          created_at: new Date().toISOString(),
          is_read: true,
        },
        unread_count: 0,
      };

      // Add the new conversation to the conversations list
      setConversations((prev) => [...prev, newConversation]);
      setSelectedConversation(newConversation);
      setMessages([]);
    }

    // Clear search and available users
    setUserSearchTerm("");
    setAvailableUsers([]);

    if (wsService && user._id) {
      wsService.markAsRead(user._id);
      setUnreadCounts((prev) => ({
        ...prev,
        [user._id]: 0,
      }));

      setConversations((prev) => {
        const updated = [...prev];
        const conversationIndex = updated.findIndex(
          (conv) => conv.conversation_user._id === user._id
        );

        if (conversationIndex !== -1) {
          updated[conversationIndex] = {
            ...updated[conversationIndex],
            unread_count: 0,
          };
        }

        return updated;
      });
    }
  };

  const requestOnlineStatus = (userIds: string[]) => {
    if (wsService && userIds.length > 0) {
      wsService.requestOnlineStatus(userIds);
    }
  };

  const searchUsers = async (searchTerm: string) => {
    if (!chatService) return;

    // Abort previous request if it exists
    if (searchAbortController) {
      searchAbortController.abort();
    }

    // Create new AbortController for this request
    const abortController = new AbortController();
    setSearchAbortController(abortController);

    try {
      setIsSearchingUsers(true);
      const result = await chatService.getUsers(
        searchTerm,
        1,
        20,
        abortController.signal
      );

      // Filter out current user and existing conversations
      const filteredUsers = result.users.filter((user) => {
        const isCurrentUser = user._id === currentUser?.id;
        const isExistingConversation = conversations.some(
          (conv) => conv.conversation_user._id === user._id
        );
        return !isCurrentUser && !isExistingConversation;
      });

      setAvailableUsers(filteredUsers);
    } catch (error) {
      // Don't log error if it was aborted
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Failed to search users:", error);
      }
      setAvailableUsers([]);
    } finally {
      setIsSearchingUsers(false);
      setSearchAbortController(null);
    }
  };

  const debouncedSearchUsers = (searchTerm: string) => {
    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Abort previous request if it exists
    if (searchAbortController) {
      searchAbortController.abort();
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      if (searchTerm.trim()) {
        searchUsers(searchTerm);
      } else {
        setAvailableUsers([]);
      }
    }, 500); // 500ms debounce

    setSearchTimeout(timeout);
  };

  const contextValue: CommunityContextType = {
    // State
    activeTab,
    searchTerm,
    selectedCategory,
    sortBy,
    conversations,
    selectedConversation,
    messages,
    isLoading,
    currentUser,
    onlineUsers,
    typingUsers,
    isConnected,
    userSearchTerm,
    selectedUserRole,
    availableUsers,
    isSearchingUsers,

    // Actions
    setActiveTab,
    setSearchTerm,
    setSelectedCategory,
    setSortBy,
    handleSendMessage,
    handleDeleteMessage,
    handleTyping,
    handleConversationSelect,
    handleUserSelect,
    setUserSearchTerm,
    setSelectedUserRole,
    requestOnlineStatus,
    debouncedSearchUsers,

    // Configuration
    userRole,
    allowedRoles,
    showForum,
    showChat,
    showUserManagement,
  };

  return (
    <CommunityContext.Provider value={contextValue}>
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity() {
  const context = useContext(CommunityContext);
  if (context === undefined) {
    throw new Error("useCommunity must be used within a CommunityProvider");
  }
  return context;
}
