'use client'

import { useTranslation } from 'react-i18next'
import { useRouter, usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ChevronDown, Globe, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FrenchFlag, USAFlag } from '@/components/flags'
import { authService } from '@/services/auth.service'
import { useAuth } from '@/contexts/auth-context'

const languages = [
  { code: 'fr', name: 'Français', FlagComponent: FrenchFlag },
  { code: 'en', name: 'English', FlagComponent: USAFlag },
]

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated } = useAuth()
  const [currentLocale, setCurrentLocale] = useState('fr')
  const [isChangingLanguage, setIsChangingLanguage] = useState(false)

        useEffect(() => {
    // Get current locale from URL first, then fallback to localStorage
    const segments = pathname.split('/')
    const urlLocale = segments[1]
    const storedLocale = localStorage.getItem('locale') || 'fr'

    // Use URL locale if it's valid, otherwise use stored locale
    let locale = storedLocale
    if (urlLocale === 'fr' || urlLocale === 'en') {
      locale = urlLocale
      // Update localStorage if it doesn't match URL locale
      if (storedLocale !== urlLocale) {
        localStorage.setItem('locale', urlLocale)
      }
    }

    console.log('LanguageSwitcher: URL locale:', urlLocale, 'Stored locale:', storedLocale, 'Final locale:', locale)
    setCurrentLocale(locale)
  }, [pathname])

  // Sync i18n language with current locale
  useEffect(() => {
    if (currentLocale && i18n.language !== currentLocale) {
      console.log('LanguageSwitcher: Syncing i18n language from', i18n.language, 'to', currentLocale)
      i18n.changeLanguage(currentLocale)
    }
  }, [currentLocale, i18n])

  const handleLanguageChange = async (locale: string) => {
    if (isChangingLanguage) return // Prevent multiple clicks

    setIsChangingLanguage(true)
    setCurrentLocale(locale)
    localStorage.setItem('locale', locale)

    // Change i18next language immediately
    await i18n.changeLanguage(locale)

    // Update URL to reflect new locale
    const segments = pathname.split('/')
    if (segments[1] === 'fr' || segments[1] === 'en') {
      segments[1] = locale
    } else {
      segments.splice(1, 0, locale)
    }
    const newPath = segments.join('/')

    // Use router.push for client-side navigation (no page refresh)
    router.push(newPath)

    // Only call API if user is authenticated
    if (isAuthenticated) {
      // Call API asynchronously without blocking the UI
      authService.updatePreferredLanguage({preferred_language: locale})
        .then(() => {
          console.log('Language preference updated successfully')
        })
        .catch((error) => {
          console.error('Failed to update language preference:', error)
          // Don't show error to user since language change was successful
        })
    }

    setIsChangingLanguage(false)
  }

  const currentLanguage = languages.find(lang => lang.code === currentLocale) || languages[0]

  // Debug logging for current state
  useEffect(() => {
    console.log('LanguageSwitcher: Current state - URL pathname:', pathname, 'Current locale:', currentLocale, 'i18n language:', i18n.language)
  }, [pathname, currentLocale, i18n.language])

  return (
    <>
      {/* Full page loader overlay */}
      {isChangingLanguage && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-lg font-medium">Changing language...</p>
          </div>
        </div>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2" disabled={isChangingLanguage}>
            <Globe className="h-4 w-4" />
            <currentLanguage.FlagComponent className="w-4 h-4" />
            <span className="hidden sm:inline">{currentLanguage.name}</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {languages.map((language) => (
            <DropdownMenuItem
              key={language.code}
              onClick={() => handleLanguageChange(language.code)}
              className={`cursor-pointer ${
                currentLocale === language.code ? 'bg-accent' : ''
              } ${isChangingLanguage ? 'opacity-50 cursor-not-allowed' : ''}`}
              disabled={isChangingLanguage}
            >
              <language.FlagComponent className="w-4 h-4 mr-2" />
              {language.name}
              {isChangingLanguage && currentLocale === language.code && (
                <span className="ml-2 text-xs text-muted-foreground">Changing...</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
