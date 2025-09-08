import { io, Socket } from "socket.io-client"
import { apiClient } from "@/lib/api"
import { CHAT_CONFIG, logChatConfig } from "@/lib/chat-config"

// Chat Types
export interface User {
  _id: string
  first_name?: string
  last_name?: string
  email: string
  role: 'PROFESSOR' | 'STUDENT' | 'SCHOOL_ADMIN' | 'SUPER_ADMIN'
  avatar?: string
  profile_pic?: string
}

export interface ChatMessage {
  _id: string
  sender_id: string
  receiver_id: string
  sender_role: 'PROFESSOR' | 'STUDENT' | 'SCHOOL_ADMIN' | 'SUPER_ADMIN'
  receiver_role: 'PROFESSOR' | 'STUDENT' | 'SCHOOL_ADMIN' | 'SUPER_ADMIN'
  message: string
  is_read: boolean
  read_at?: string
  created_at: string
  updated_at: string
}

export interface Conversation {
  conversation_user: {
    _id: string
    first_name?: string
    last_name?: string
    email?: string
    role: string
    profile_pic?: string
  }
  conversation_user_role: string
  last_message: {
    _id: string
    message: string
    created_at: string
    is_read: boolean
    sender_id?: string
    sender_name?: string
  }
  unread_count: number
}

// Chat Service for REST API calls
export class ChatService {
  constructor() {
    // No parameters needed - API client handles authentication
  }

  async getConversations(page = 1, limit = 20, userId?: string, userRole?: string): Promise<{ conversations: Conversation[], total: number }> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(userId && { user_id: userId }),
      ...(userRole && { user_role: userRole })
    })

    const response = await apiClient.get(`/chat/conversations-with-details?${params}`)

    if (!response.success) {
      throw new Error(response.message || 'Failed to fetch conversations')
    }

    return response.data
  }

     async getMessages(userId: string, page = 1, limit = 50): Promise<{ messages: ChatMessage[], total: number }> {
     const params = new URLSearchParams({
       page: page.toString(),
       limit: limit.toString()
     })

     const response = await apiClient.get(`/chat/messages/${userId}?${params}`)

     if (!response.success) {
       throw new Error(response.message || 'Failed to fetch messages')
     }

     return response.data
   }

     async getUsers(search?: string, page = 1, limit = 20, signal?: AbortSignal): Promise<{ users: User[], total: number }> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })

    if (search) {
      params.append('search', search)
    }

    const response = await apiClient.get(`/chat/users?${params}`, signal)

    if (!response.success) {
      throw new Error(response.message || 'Failed to fetch users')
    }

    // Transform the response to match our User interface
    const transformedUsers: User[] = response.data.users.map((item: any) => ({
      _id: item.conversation_user._id,
      first_name: item.conversation_user.first_name,
      last_name: item.conversation_user.last_name,
      email: item.conversation_user.email,
      role: item.conversation_user.role,
      avatar: item.conversation_user.avatar,
      profile_pic: item.conversation_user.profile_pic
    }))

    return {
      users: transformedUsers,
      total: response.data.total
    }
  }
}

// WebSocket Service for real-time communication
export class ChatWebSocketService {
  private socket: Socket | null = null
  private token: string
  private eventHandlers: Map<string, Function[]> = new Map()
  private baseUrl: string

  constructor(token: string) {
    this.token = token
    this.baseUrl = process.env.NEXT_PUBLIC_FRONT_URL || "https://api.ai-professor.websitetestingbox.com"
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Handle WebSocket URL construction
      let wsUrl = this.baseUrl

      // If baseUrl is already a WebSocket URL, use it as is
      if (wsUrl.startsWith('ws://') || wsUrl.startsWith('wss://')) {
        // Do nothing, already correct
      } else {
        // Convert HTTP/HTTPS to WebSocket protocol
        wsUrl = wsUrl.replace(/^https?:\/\//, 'wss://').replace(/^http:\/\//, 'ws://')
      }

      // Build endpoints from configuration
      const endpoints = [
        // Production endpoints - handle empty endpoint case
        ...CHAT_CONFIG.WS_ENDPOINTS.map(endpoint =>
          endpoint === '' ? wsUrl : `${wsUrl}${endpoint}`
        ),
        // Development fallback endpoints
        ...CHAT_CONFIG.DEV_ENDPOINTS,
        // HTTPS versions of development endpoints
        ...CHAT_CONFIG.DEV_ENDPOINTS.map(endpoint => endpoint.replace('ws://', 'wss://'))
      ];



      let currentEndpointIndex = 0;

      const tryConnect = () => {
        const endpoint = endpoints[currentEndpointIndex];


        this.socket = io(endpoint, {
          auth: { token: this.token },
          transports: ['websocket', 'polling'],
          timeout: CHAT_CONFIG.CONNECTION_TIMEOUT,
          reconnection: false // We'll handle reconnection manually
        });

        this.socket.on('connect', () => {

          resolve();
        });



        this.socket.on('connect_error', (error: any) => {
          // Try next endpoint if available
          currentEndpointIndex++;
          if (currentEndpointIndex < endpoints.length) {
            this.socket?.disconnect();
            setTimeout(tryConnect, 1000);
          } else {
            reject(new Error('Failed to connect to any WebSocket endpoint'));
          }
        });

        this.socket.on('error', (error: any) => {
          reject(error);
        });

        this.socket.on('disconnect', (reason: string) => {
          this.emit('disconnect', { reason });
        });

        this.socket.on('reconnect', (attemptNumber: number) => {
          this.emit('reconnect', { attemptNumber });
        });

        this.socket.on('reconnect_error', (error: any) => {
          this.emit('reconnect_error', { error });
        });

        this.socket.on('reconnect_failed', () => {
          this.emit('reconnect_failed', {});
        });

        this.setupEventListeners();
      };

      tryConnect();
    });
  }

  private setupEventListeners(): void {
    if (!this.socket) return

    this.socket.on('NEW_MESSAGE', (message: ChatMessage) => {
      this.emit('NEW_MESSAGE', message)
    })

    this.socket.on('MESSAGE_SENT', (message: ChatMessage) => {
      this.emit('MESSAGE_SENT', message)
    })

    this.socket.on('MESSAGE_DELETED', (data: any) => {
      this.emit('MESSAGE_DELETED', data)
    })

    this.socket.on('MESSAGES_READ', (data: any) => {
      this.emit('MESSAGES_READ', data)
    })

    this.socket.on('USER_TYPING', (data: any) => {
      this.emit('USER_TYPING', data)
    })

    this.socket.on('USER_ONLINE', (data: any) => {
      this.emit('USER_ONLINE', data)
    })

    this.socket.on('USER_OFFLINE', (data: any) => {
      this.emit('USER_OFFLINE', data)
    })

         this.socket.on('PONG', (data: any) => {
       this.emit('PONG', data)
     })

     this.socket.on('ONLINE_STATUS_RESPONSE', (data: any) => {
       this.emit('ONLINE_STATUS_RESPONSE', data)
     })
  }

  sendMessage(receiverId: string, receiverRole: string, message: string): void {
    if (!this.socket) {
      return
    }

    if (!this.socket.connected) {
      return
    }

    const messageData = {
      receiver_id: receiverId,
      receiver_role: receiverRole,
      message: message
    }

    this.socket.emit('SEND_MESSAGE', messageData, (acknowledgement: any) => {
      // Handle acknowledgement if needed
    })

    // Add error handling for the emit
    this.socket.on('error', (error: any) => {
      // Handle error if needed
    })
  }

  markAsRead(senderId: string): void {
    this.socket?.emit('MARK_READ', {
      sender_id: senderId
    })
  }

  deleteMessage(messageId: string): void {
    this.socket?.emit('DELETE_MESSAGE', {
      message_id: messageId
    })
  }

  startTyping(receiverId: string): void {
    this.socket?.emit('TYPING_START', {
      receiver_id: receiverId
    })
  }

  stopTyping(receiverId: string): void {
    this.socket?.emit('TYPING_STOP', {
      receiver_id: receiverId
    })
  }

  ping(): void {
    this.socket?.emit('PING')
  }

  on(event: string, handler: Function): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, [])
    }
    this.eventHandlers.get(event)!.push(handler)
  }

  private emit(event: string, data: any): void {
    const handlers = this.eventHandlers.get(event)
    if (handlers) {
      handlers.forEach(handler => handler(data))
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect()
    }
  }

  reconnect(): Promise<void> {
    if (this.socket) {
      this.socket.disconnect()
    }
    return this.connect()
  }

  isConnected(): boolean {
    return this.socket?.connected || false
  }

  notifyOffline(userId: string): void {
    this.socket?.emit('USER_OFFLINE', {
      user_id: userId
    })
  }

  requestOnlineStatus(userIds: string[]): void {
    this.socket?.emit('GET_ONLINE_STATUS', {
      user_ids: userIds
    })
  }
}
