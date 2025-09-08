export function getUserInitials(firstName?: string | null, lastName?: string | null, fullName?: string | null): string {
  // Handle null/undefined values safely
  const safeFirstName = firstName || ""
  const safeLastName = lastName || ""
  const safeFullName = fullName || ""

  if (safeFirstName && safeLastName) {
    return `${safeFirstName.charAt(0)}${safeLastName.charAt(0)}`.toUpperCase()
  }

  if (safeFullName && typeof safeFullName === "string") {
    const names = safeFullName.trim().split(" ")
    if (names.length >= 2) {
      return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase()
    }
    return names[0].charAt(0).toUpperCase()
  }

  if (safeFirstName && typeof safeFirstName === "string") {
    return safeFirstName.charAt(0).toUpperCase()
  }

  if (safeLastName && typeof safeLastName === "string") {
    return safeLastName.charAt(0).toUpperCase()
  }

  return "U"
}

export function getUserAvatarSrc(firstName?: string, lastName?: string, avatar?: string | null): string | null {
  if (!avatar || typeof avatar !== "string") {
    return getAvatarUrl(firstName, lastName)
  }

  // Check if it's a valid URL or base64 image
  if (avatar.startsWith("http") || avatar.startsWith("data:image/")) {
    return avatar
  }

  // If it's just a placeholder or invalid, return null
  if (avatar.includes("placeholder") || avatar === "" || avatar === "/placeholder.svg") {
    return null
  }

  return avatar
}

export function getAvatarUrl(firstName?: string, lastName?: string): string {
  if (!firstName && !lastName) {
    return `https://api.dicebear.com/7.x/initials/svg?seed=User`
  }

  const name = `${firstName || ""} ${lastName || ""}`.trim()
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`
}

export function getInitials(firstName?: string, lastName?: string): string {
  const first = firstName?.charAt(0)?.toUpperCase() || ""
  const last = lastName?.charAt(0)?.toUpperCase() || ""
  return `${first}${last}` || "U"
}

export function uploadImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result)
      } else {
        reject(new Error("Failed to convert file to base64"))
      }
    }
    reader.onerror = () => reject(new Error("Failed to read file"))
    reader.readAsDataURL(file)
  })
}
