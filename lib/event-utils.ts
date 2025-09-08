// Custom event utilities for cross-component communication

export const PROFILE_UPDATED_EVENT = 'profileUpdated'

export const triggerProfileUpdated = () => {
  // Dispatch a custom event that other components can listen to
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, {
    detail: {
      timestamp: Date.now(),
      source: 'account-page'
    }
  }))
}

export const listenToProfileUpdates = (callback: (event: CustomEvent) => void) => {
  const handleEvent = (event: CustomEvent) => {
    callback(event)
  }

  window.addEventListener(PROFILE_UPDATED_EVENT, handleEvent as EventListener)

  // Return cleanup function
  return () => {
    window.removeEventListener(PROFILE_UPDATED_EVENT, handleEvent as EventListener)
  }
}
