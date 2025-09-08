import { toast } from "sonner";

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl =
      process.env.NEXT_PUBLIC_API_URL ||
      "https://api.ai-professor.websitetestingbox.com";
  }

  private async refreshToken(): Promise<boolean> {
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

      // Use the local API endpoint which will forward to backend
      const response = await fetch(`/api/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refresh_token: refreshToken,
        }),
      });

      if (!response.ok) {
        console.log("Token refresh failed:", response.status);
        return false;
      }

      const data = await response.json();

      if (data.success && data.data.access_token) {
        // Store new tokens
        const isRememberMe = localStorage.getItem("token") !== null;

        if (isRememberMe) {
          localStorage.setItem("token", data.data.access_token);
          if (data.data.refresh_token) {
            localStorage.setItem("refreshToken", data.data.refresh_token);
          }
          if (data.data.access_token_expires_in) {
            localStorage.setItem(
              "tokenExpiry",
              (Date.now() + data.data.access_token_expires_in * 1000).toString()
            );
          }
        } else {
          sessionStorage.setItem("token", data.data.access_token);
          if (data.data.refresh_token) {
            sessionStorage.setItem("refreshToken", data.data.refresh_token);
          }
          if (data.data.access_token_expires_in) {
            sessionStorage.setItem(
              "tokenExpiry",
              (Date.now() + data.data.access_token_expires_in * 1000).toString()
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

  private isTokenExpired(): boolean {
    // Check localStorage first, then sessionStorage
    let expiryStr = localStorage.getItem("tokenExpiry");
    if (!expiryStr) {
      expiryStr = sessionStorage.getItem("tokenExpiry");
    }

    if (!expiryStr) {
      return false; // No expiry set, assume not expired
    }

    const expiry = parseInt(expiryStr);
    const now = Date.now();
    return now >= expiry;
  }

  private getAuthHeaders(): HeadersInit {
    // Try localStorage first, then sessionStorage
    let token = localStorage.getItem("token");
    if (!token) {
      token = sessionStorage.getItem("token");
    }

    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private clearAuthData(): void {
    const storageItems = [
      "token",
      "refreshToken",
      "tokenExpiry",
      "refreshTokenExpiry",
      "user",
    ];

    storageItems.forEach((item) => {
      localStorage.removeItem(item);
      sessionStorage.removeItem(item);
    });
  }

  private handleAuthFailure(): void {
    this.clearAuthData();

    if (typeof window !== "undefined") {
      toast.error("Your session has expired. Please log in again.");
      setTimeout(() => {
        window.location.href = "/login";
      }, 4000);
    }
  }

  private async makeRequest<T>(
    url: string,
    options: RequestInit,
    signal?: AbortSignal
  ): Promise<{ response: Response; data: any }> {
    const response = await fetch(url, {
      ...options,
      signal: signal || options.signal,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
    });

    const data = await response.json();
    return { response, data };
  }

  async request<T = any>(
    endpoint: string,
    options: RequestInit = {},
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    try {
      // Build URL
      const url = endpoint.startsWith("http")
        ? endpoint
        : this.baseUrl + (endpoint.startsWith("/") ? endpoint : `/${endpoint}`);

      // Check token expiration and refresh if needed
      if (this.isTokenExpired()) {
        console.log("Token expired, attempting refresh...");
        const refreshSuccess = await this.refreshToken();
        if (!refreshSuccess) {
          this.handleAuthFailure();
          return { success: false, error: "Authentication failed" };
        }
      }

      // Make initial request
      let { response, data } = await this.makeRequest(url, options, signal);

      // Handle 401 errors with token refresh
      if (response.status === 401) {
        console.log("Received 401, attempting token refresh...");
        const refreshSuccess = await this.refreshToken();

        if (!refreshSuccess) {
          this.handleAuthFailure();
          return { success: false, error: "Authentication failed" };
        }

        // Retry request with new token
        const retryResult = await this.makeRequest(url, options, signal);
        response = retryResult.response;
        data = retryResult.data;
      }

      // Return appropriate response
      if (!response.ok) {
        return {
          success: false,
          error: data.message || `HTTP error! status: ${response.status}`,
        };
      }

      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Network error",
      };
    }
  }

  async get<T = any>(
    endpoint: string,
    signal?: AbortSignal
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "GET" }, signal);
  }

  async post<T = any>(endpoint: string, data: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async put<T = any>(endpoint: string, data: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "PATCH",
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
export default apiClient;
