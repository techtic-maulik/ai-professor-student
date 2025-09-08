import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "../globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { RouteGuard } from "@/components/route-guard"
import { AuthProvider } from "@/contexts/auth-context"
import { TranslationProvider } from "@/components/translation-provider"
import { getI18nProps } from "@/lib/i18n"

const inter = Inter({ subsets: ["latin"] })

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params

  return {
    title: locale === 'fr' ? "Portail Étudiant - Apprentissage de la Psychologie" : "Student Portal - Psychology Learning",
    description: locale === 'fr'
      ? "Un système de gestion d'apprentissage complet pour les étudiants en psychologie"
      : "A comprehensive learning management system for psychology students",
    generator: 'v0.dev',
  }
}

export async function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    minimumScale: 1,
    maximumScale: 1,
    userScalable: false,
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const i18nProps = await getI18nProps(locale)

  return (
    <html lang={locale} translate="no" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body className={inter.className}>
        <TranslationProvider {...i18nProps}>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
            <AuthProvider>
              <RouteGuard>{children}</RouteGuard>
              <Toaster />
            </AuthProvider>
          </ThemeProvider>
        </TranslationProvider>
      </body>
    </html>
  )
}
