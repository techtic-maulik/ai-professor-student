export const CHAT_CONFIG = {
  // WebSocket Configuration - Use the working URL from your other repo
  WS_URL: process.env.NEXT_PUBLIC_FRONT_URL || "wss://api.ai-professor.websitetestingbox.com",

  // API Configuration
  API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ai-professor.websitetestingbox.com",

  // Frontend URL (for profile images, etc.)
  FRONT_URL: process.env.NEXT_PUBLIC_FRONT_URL || "https://api.ai-professor.websitetestingbox.com",

  // WebSocket endpoints to try - Start with the working one from your other repo
  WS_ENDPOINTS: [
    '/chat',  // This should work since it works in your other repo
    '',       // Try without endpoint (just the base URL)
    '/socket.io/',
    '/ws/chat'
  ],

  // Fallback endpoints for development
  DEV_ENDPOINTS: [
    'ws://localhost:5000/chat',
    'ws://localhost:3001/chat',
    'ws://localhost:3000/chat'
  ],

  // Connection settings
  CONNECTION_TIMEOUT: 10000,
  RECONNECTION_ATTEMPTS: 3,
  PING_INTERVAL: 30000, // 30 seconds

  // Debug mode
  DEBUG: process.env.NODE_ENV === 'development'
}

export const logChatConfig = () => {
  if (CHAT_CONFIG.DEBUG) {
  }
}
