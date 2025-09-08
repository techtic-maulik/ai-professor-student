import { apiClient } from "@/lib/api";
import { getLocalizedMessage, getCurrentLocale } from "@/lib/utils/error-i18n";

interface LoginResponse {
  message: string;
  access_token: string;
  refresh_token: string;
  access_token_expires_in: number;
  refresh_token_expires_in: number;
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    student_code: string;
    school_id: string;
    role: string;
  };
}

interface UserProfile {
  _id?: string;
  id?: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
  school_id: string;
  student_code: string;
  school: {
    name: string;
  };
  profile_pic?: string;
  role: {
    id: string;
    name: string;
  };
  created_at: string;
  updated_at: string;
  last_logged_in: string;
}

interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

class AuthService {
  async login(
    email: string,
    password: string,
    rememberMe: boolean = false,
    preferred_language?: string
  ) {
    try {
      const response = await apiClient.post("/auth/student/login", {
        email,
        password,
        rememberMe,
        preferred_language,
      });
      console.log("Login response:", response);

      // Check if response has error structure
      if (response.success == false) {
        // Handle multilingual error messages
        const currentLocale = getCurrentLocale();
        const localizedError = getLocalizedMessage(
          response.error,
          currentLocale
        );
        throw new Error(localizedError || "Login failed");
      }

      // Check if response has success structure with new format
      if (response.data.access_token && response.data.user) {
        return {
          token: response.data.access_token,
          refreshToken: response.data.refresh_token,
          accessTokenExpiresIn: response.data.access_token_expires_in,
          refreshTokenExpiresIn: response.data.refresh_token_expires_in,
          user: response.data.user,
          school: response.data.school,
        };
      }

      throw new Error("Invalid response structure");
    } catch (error: any) {
      console.error("Login error:", error);

      // If it's an API error with response data
      if (error.response?.data) {
        const errorData = error.response.data;
        // Handle multilingual error messages from response data
        const currentLocale = getCurrentLocale();
        const localizedError = getLocalizedMessage(
          errorData.message,
          currentLocale
        );
        throw new Error(localizedError || "Login failed");
      }

      // If it's our own error
      if (error.message) {
        throw error;
      }

      throw new Error("An unexpected error occurred");
    }
  }

  async getProfile(): Promise<UserProfile> {
    try {
      console.log("AuthService.getProfile called");

      const response = await apiClient.get("/auth/me");

      console.log("Profile API response:", response);

      if (response.success && response.data) {
        return response.data;
      } else {
        throw new Error("Invalid response structure");
      }
    } catch (error) {
      console.error("Profile fetch error:", error);
      throw error;
    }
  }

  async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    try {
      console.log("AuthService.forgotPassword called with:", { email });

      const response = await apiClient.post("/auth/forgot-password", {
        email,
      });

      console.log("Forgot password API response:", response);

      if (response.success) {
        return {
          success: true,
          message:
            response.data?.message || "Password reset email sent successfully",
        };
      } else {
        throw new Error(response.error || "Failed to send reset email");
      }
    } catch (error) {
      console.error("Forgot password error:", error);
      throw error;
    }
  }

  async setNewPassword(
    currentPassword: string,
    newPassword: string
  ): Promise<ForgotPasswordResponse> {
    let token = localStorage.getItem("token");
    if (!token) {
      token = sessionStorage.getItem("token");
    }
    try {
      const response = await apiClient.post("/auth/set-new-password", {
        token,
        current_password: currentPassword,
        new_password: newPassword,
      });

      if (response.success) {
        return {
          success: true,
          message: response.data?.message || "Password changed successfully",
        };
      } else {
        throw new Error(response.error || "Failed to change password");
      }
    } catch (error) {
      console.error("Set new password error:", error);
      throw error;
    }
  }

  async updatePreferredLanguage(data: {
    preferred_language: string;
  }): Promise<any> {
    try {
      const response = await apiClient.post(
        "/auth/update-preferred-language",
        data
      );
      if (!response.success) {
        throw new Error(
          response.error || "Failed to update language preference"
        );
      }
      return response.data;
    } catch (error: any) {
      console.error("Update student profile error:", error);

      // If it's an API error with response data
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(errorData.message || "Failed to update profile");
      }

      // If it's our own error
      if (error.message) {
        throw error;
      }

      throw new Error("An unexpected error occurred");
    }
  }

  async refreshToken(): Promise<boolean> {
    try {
      // Get refresh token from storage
      let refreshToken = localStorage.getItem("refreshToken");
      if (!refreshToken) {
        refreshToken = sessionStorage.getItem("refreshToken");
      }

      if (!refreshToken) {
        console.log("No refresh token found");
        return false;
      }

      const response = await apiClient.post("/auth/refresh", {
        refresh_token: refreshToken,
      });

      if (!response.success) {
        console.log("Token refresh failed:", response.error);
        return false;
      }

      const data = response.data;

      if (data.access_token) {
        // Store new tokens
        const isRememberMe = localStorage.getItem("token") !== null;

        if (isRememberMe) {
          localStorage.setItem("token", data.access_token);
          if (data.refresh_token) {
            localStorage.setItem("refreshToken", data.refresh_token);
          }
          if (data.access_token_expires_in) {
            localStorage.setItem(
              "tokenExpiry",
              (Date.now() + data.access_token_expires_in * 1000).toString()
            );
          }
        } else {
          sessionStorage.setItem("token", data.access_token);
          if (data.refresh_token) {
            sessionStorage.setItem("refreshToken", data.refresh_token);
          }
          if (data.access_token_expires_in) {
            sessionStorage.setItem(
              "tokenExpiry",
              (Date.now() + data.access_token_expires_in * 1000).toString()
            );
          }
        }

        console.log("Token refreshed successfully");
        return true;
      }

      return false;
    } catch (error) {
      console.error("Error refreshing token:", error);
      return false;
    }
  }

  async uploadProfileImageDirect(file: File): Promise<string> {
    // Clean file name - replace invalid characters with hyphens
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");

    // Step 1: Get upload URL
    const urlResult = await apiClient.post("/upload/profile-url", {
      fileName: encodeURIComponent(cleanFileName),
      mimeType: file.type,
    });

    if (!urlResult.success) {
      throw new Error("Failed to get upload URL");
    }

    // Step 2: Upload file to profile image endpoint
    const fileContent = await file;
    const token = this.getToken();
    const contentType = file.type;

    if (
      process.env.NEXT_PUBLIC_NODE_ENV === "production" &&
      (urlResult.data as any)?.uploadUrl
    ) {
      const response = await fetch((urlResult.data as any)?.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
        },
        body: fileContent,
      });

      if (!response.ok) {
        throw new Error("Failed to upload logo");
      }

      return (urlResult.data as any)?.fileUrl || "";
    }
    
    const response = await fetch(
      `${
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "https://api.ai-professor.websitetestingbox.com"
      }/api/upload/profile?filename=${encodeURIComponent(cleanFileName)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: fileContent,
      }
    );

    if (!response.ok) {
      throw new Error("Failed to upload profile image");
    }
    const result = await response.json();
    return result.key || result.path || "";
  }

  async updateStudentProfile(
    studentId: string,
    schoolId: string,
    profileData: {
      first_name?: string;
      last_name?: string;
      email?: string;
      phone?: string;
      address?: string;
      date_of_birth?: string;
      profile_pic?: string;
    }
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      console.log("AuthService.updateStudentProfile called with:", {
        studentId,
        schoolId,
        profileData,
      });

      const response = await apiClient.patch(
        `/students/${studentId}?school_id=${schoolId}`,
        profileData
      );

      console.log("Update student profile API response:", response);

      if (response.success) {
        return {
          success: true,
          message: "Profile updated successfully",
          data: response.data,
        };
      } else {
        throw new Error(response.error || "Failed to update profile");
      }
    } catch (error: any) {
      console.error("Update student profile error:", error);

      // If it's an API error with response data
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(errorData.message || "Failed to update profile");
      }

      // If it's our own error
      if (error.message) {
        throw error;
      }

      throw new Error("An unexpected error occurred");
    }
  }

  logout(): void {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("tokenExpiry");
    localStorage.removeItem("refreshTokenExpiry");
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("refreshToken");
    sessionStorage.removeItem("tokenExpiry");
    sessionStorage.removeItem("refreshTokenExpiry");
  }

  getToken(): string | null {
    // Try localStorage first, then sessionStorage
    let token = localStorage.getItem("token");
    if (!token) {
      token = sessionStorage.getItem("token");
    }
    return token;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token;
  }

  getCurrentUser(): any {
    // Try localStorage first, then sessionStorage
    let userStr = localStorage.getItem("user");
    if (!userStr) {
      userStr = sessionStorage.getItem("user");
    }
    return userStr ? JSON.parse(userStr) : null;
  }

  isRememberMeEnabled(): boolean {
    // Check if token exists in localStorage (remember me) vs sessionStorage (session-based)
    return localStorage.getItem("token") !== null;
  }

  isTokenExpired(): boolean {
    // Check localStorage first, then sessionStorage
    let expiryStr = localStorage.getItem("tokenExpiry");
    if (!expiryStr) {
      expiryStr = sessionStorage.getItem("tokenExpiry");
    }

    if (!expiryStr) {
      // If no expiry is set, token expires when browser closes (session storage behavior)
      console.log("No token expiry set, treating as session-based");
      return false;
    }

    const expiry = parseInt(expiryStr);
    const now = Date.now();
    const isExpired = now >= expiry;

    console.log("Token expiry check:", { expiryStr, expiry, now, isExpired });

    return isExpired;
  }

  isRefreshTokenExpired(): boolean {
    // Check localStorage first, then sessionStorage
    let expiryStr = localStorage.getItem("refreshTokenExpiry");
    if (!expiryStr) {
      expiryStr = sessionStorage.getItem("refreshTokenExpiry");
    }

    if (!expiryStr) {
      // If no refresh token expiry is set, assume it's valid
      console.log("No refresh token expiry set, assuming valid");
      return false;
    }

    const expiry = parseInt(expiryStr);
    const now = Date.now();
    const isExpired = now >= expiry;

    console.log("Refresh token expiry check:", {
      expiryStr,
      expiry,
      now,
      isExpired,
    });

    return isExpired;
  }

  canRefreshToken(): boolean {
    const refreshToken =
      localStorage.getItem("refreshToken") ||
      sessionStorage.getItem("refreshToken");
    if (!refreshToken) {
      return false;
    }

    // Check if refresh token is expired
    if (this.isRefreshTokenExpired()) {
      return false;
    }

    return true;
  }

  shouldAutoLogin(): boolean {
    const token = this.getToken();
    const rememberMe = this.isRememberMeEnabled();
    const isExpired = this.isTokenExpired();

    const shouldAuto = !!token && rememberMe && !isExpired;
    console.log("shouldAutoLogin check:", {
      token: !!token,
      rememberMe,
      isExpired,
      shouldAuto,
    });

    return shouldAuto;
  }

  /**
   * @deprecated – use getCurrentUser instead.
   * Added for backward-compatibility with pages that still call authService.getUser()
   */
  getUser(): any {
    return this.getCurrentUser();
  }
}

export const authService = new AuthService();
