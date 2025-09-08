/**
 * Password validation utility functions
 */

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])[A-Za-z\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{8,}$/

export const validatePassword = (password: string): { isValid: boolean; error?: string } => {
  if (!password) {
    return { isValid: false, error: "Password is required" }
  }


  if (!PASSWORD_REGEX.test(password)) {
    return {
      isValid: false,
      error: "Password must be 8 characters long with at least one uppercase letter, one special character and one number."
    }
  }

  return { isValid: true }
}

export const getPasswordRequirements = () => [
  "At least 8 characters long",
  "At least one uppercase letter (A-Z)",
  "At least one lowercase letter (a-z)",
  "At least one number (0-9)",
  "At least one special character (!@#$%^&*()_+-=[]{}|;':\",./<>?)"
]
