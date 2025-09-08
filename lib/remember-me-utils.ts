import { authService } from "@/services/auth.service"

export const rememberMeUtils = {
  /**
   * Check if the user should be automatically logged in
   */
  shouldAutoLogin(): boolean {
    return authService.shouldAutoLogin()
  },

  /**
   * Check if remember me is enabled
   */
  isRememberMeEnabled(): boolean {
    return authService.isRememberMeEnabled()
  },

  /**
   * Check if the current token is expired
   */
  isTokenExpired(): boolean {
    return authService.isTokenExpired()
  },

  /**
   * Get the token expiry date
   */
  getTokenExpiry(): Date | null {
    const expiryStr = localStorage.getItem("tokenExpiry")
    return expiryStr ? new Date(expiryStr) : null
  },

  /**
   * Clear all remember me related data
   */
  clearRememberMeData(): void {
    localStorage.removeItem("rememberMe")
    localStorage.removeItem("tokenExpiry")
  },

  /**
   * Get remaining days until token expires
   */
  getDaysUntilExpiry(): number | null {
    const expiry = this.getTokenExpiry()
    if (!expiry) return null

    const now = new Date()
    const diffTime = expiry.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    return diffDays > 0 ? diffDays : 0
  }
}
