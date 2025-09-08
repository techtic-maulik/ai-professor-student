'use client'

import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { useEffect, useState } from 'react'

export function TranslationProvider({
  children,
  locale,
  namespaces,
  resources,
}: {
  children: React.ReactNode
  locale: string
  namespaces: string[]
  resources: any
}) {
  const [instance] = useState(() => createInstance())
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    // Only initialize on client side
    if (typeof window !== 'undefined') {
      instance
        .use(initReactI18next)
        .init({
          debug: process.env.NODE_ENV === 'development',
          fallbackLng: 'fr',
          supportedLngs: ['fr', 'en'],
          defaultNS: 'common',
          fallbackNS: 'common',
          ns: namespaces,
          resources,
          lng: locale,
        })
        .then(() => {
          setIsInitialized(true)
        })
        .catch((error) => {
          console.error('Failed to initialize i18next:', error)
          setIsInitialized(true) // Still set to true to avoid blocking the app
        })
    } else {
      // On server side, just set as initialized
      setIsInitialized(true)
    }
  }, [instance, locale, namespaces, resources])

  // Show loading state while initializing
  if (!isInitialized) {
    return <div style={{ visibility: 'hidden' }}>{children}</div>
  }

  return children
}
