"use client";

import type React from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { authService } from "@/services/auth.service";
import { getLocalizedMessage, getCurrentLocale } from "@/lib/utils/error-i18n";

interface User {
  id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  email: string;
  role: string;
  avatar: string;
  student_code?: string;
  profile_pic?: string;
  school_id?: string;
  school_logo?: string;
  school_name?: string;
  role_id?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean,
    preferred_language?: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const login = async (
    email: string,
    password: string,
    rememberMe: boolean = false,
    preferred_language?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await authService.login(
        email,
        password,
        rememberMe,
        preferred_language
      );

      if (response && response.token && response.user) {
        const {
          token,
          refreshToken,
          accessTokenExpiresIn,
          refreshTokenExpiresIn,
          user: userData,
          school,
        } = response;

        // Store tokens
        if (rememberMe) {
          localStorage.setItem("token", token);
          localStorage.setItem("refreshToken", refreshToken);
          localStorage.setItem(
            "tokenExpiry",
            (Date.now() + (accessTokenExpiresIn || 900) * 1000).toString()
          );
          localStorage.setItem(
            "refreshTokenExpiry",
            (Date.now() + (refreshTokenExpiresIn || 2592000) * 1000).toString()
          );
        } else {
          sessionStorage.setItem("token", token);
          sessionStorage.setItem("refreshToken", refreshToken);
          sessionStorage.setItem(
            "tokenExpiry",
            (Date.now() + (accessTokenExpiresIn || 900) * 1000).toString()
          );
          sessionStorage.setItem(
            "refreshTokenExpiry",
            (Date.now() + (refreshTokenExpiresIn || 2592000) * 1000).toString()
          );
        }

        const user: User = {
          id: userData.id,
          name: `${userData.first_name} ${userData.last_name}`,
          first_name: userData.first_name,
          last_name: userData.last_name,
          email: userData.email,
          role: "student",
          avatar: "/placeholder.svg?height=32&width=32",
          profile_pic: userData.profile_pic,
          student_code: userData.student_code,
          school_id: userData.school_id,
          role_id: userData.role,
          school_logo: school?.logo,
          school_name: school?.name || "Unknown School",
        };

        // Store user data
        if (rememberMe) {
          localStorage.setItem("user", JSON.stringify(user));
        } else {
          sessionStorage.setItem("user", JSON.stringify(user));
        }

        setUser(user);
        setIsAuthenticated(true);

        return { success: true };
      }
      return { success: false, error: "Invalid credentials" };
    } catch (error: any) {
      console.error("Login error:", error);

      // Handle multilingual error messages
      const currentLocale = getCurrentLocale();
      let errorMessage = "An unexpected error occurred";

      if (error.message) {
        errorMessage = getLocalizedMessage(error.message, currentLocale);
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("tokenExpiry");
    localStorage.removeItem("refreshTokenExpiry");
    localStorage.removeItem("user");
    localStorage.removeItem("school");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("refreshToken");
    sessionStorage.removeItem("tokenExpiry");
    sessionStorage.removeItem("refreshTokenExpiry");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("school");
  };

  const refreshProfile = async () => {
    try {
      const response = await authService.getProfile();
      if (response) {
        const userData = response;
        const userId = userData.id || userData._id;
        const roleId =
          typeof userData.role === "object" ? userData.role.id : userData.role;

        if (userId) {
          setUser({
            id: userId,
            name: `${userData.first_name} ${userData.last_name}`,
            first_name: userData.first_name,
            last_name: userData.last_name,
            email: userData.email,
            role: "student",
            avatar: "/placeholder.svg?height=32&width=32",
            profile_pic: userData.profile_pic,
            student_code: userData.student_code,
            school_id: userData.school_id,
            role_id: roleId,
          });
          setIsAuthenticated(true);
        }
      }
    } catch (error) {
      console.error("Failed to refresh profile:", error);
      logout();
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshProfile,
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const storedUser = authService.getCurrentUser();
      const token = authService.getToken();
      const isExpired = authService.isTokenExpired();

      // If we have a token and it's not expired, try to restore the user
      if (token && !isExpired) {
        if (storedUser) {
          try {
            setUser(storedUser);
            setIsAuthenticated(true);
          } catch (error) {
            console.error("Failed to parse stored user:", error);
            // Clear user data from both storages
            localStorage.removeItem("user");
            sessionStorage.removeItem("user");
            setUser(null);
          }
        } else {
          // No stored user but valid token - try to get profile once
          try {
            await refreshProfile();
          } catch (error) {
            console.error("Failed to refresh user data:", error);
            // If refresh fails, clear invalid data from both storages
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("tokenExpiry");
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("user");
            sessionStorage.removeItem("tokenExpiry");
            setUser(null);
          }
        }
      } else if (token && isExpired) {
        // Token exists but is expired - try to refresh it first
        console.log("Token expired, attempting refresh...");
        try {
          // Check if we can actually refresh the token
          if (authService.canRefreshToken()) {
            const refreshSuccess = await authService.refreshToken();
            if (refreshSuccess) {
              // Token refresh successful, try to restore user
              if (storedUser) {
                setUser(storedUser);
                setIsAuthenticated(true);
              } else {
                // Try to get profile with refreshed token
                await refreshProfile();
              }
            } else {
              // Refresh failed, clear all data
              console.log("Token refresh failed, clearing auth data");
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              localStorage.removeItem("tokenExpiry");
              localStorage.removeItem("refreshToken");
              localStorage.removeItem("refreshTokenExpiry");
              sessionStorage.removeItem("token");
              sessionStorage.removeItem("user");
              sessionStorage.removeItem("tokenExpiry");
              sessionStorage.removeItem("refreshToken");
              sessionStorage.removeItem("refreshTokenExpiry");
              setUser(null);
            }
          } else {
            // Cannot refresh token, clear all data
            console.log("Cannot refresh token, clearing auth data");
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("tokenExpiry");
            localStorage.removeItem("refreshToken");
            localStorage.removeItem("refreshTokenExpiry");
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("user");
            sessionStorage.removeItem("tokenExpiry");
            sessionStorage.removeItem("refreshToken");
            sessionStorage.removeItem("refreshTokenExpiry");
            setUser(null);
          }
        } catch (error) {
          console.error("Error during token refresh:", error);
          // Clear all data on error
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("tokenExpiry");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("refreshTokenExpiry");
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");
          sessionStorage.removeItem("tokenExpiry");
          sessionStorage.removeItem("refreshToken");
          sessionStorage.removeItem("refreshTokenExpiry");
          setUser(null);
        }
      } else {
        // No token, ensure all data is cleared from both storages
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("tokenExpiry");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("refreshTokenExpiry");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        sessionStorage.removeItem("tokenExpiry");
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("refreshTokenExpiry");
        setUser(null);
      }

      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
