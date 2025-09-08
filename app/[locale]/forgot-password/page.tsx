"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, ArrowLeft, CheckCircle } from "lucide-react"
import Link from "next/link"
import { useTranslation } from "react-i18next"
import { useParams } from "next/navigation"
import { authService } from "@/services/auth.service"

export default function ForgotPasswordPage() {
  const { t } = useTranslation()
  const params = useParams()
  const locale = params.locale as string
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isEmailSent, setIsEmailSent] = useState(false)
  const [error, setError] = useState("")

  const validateEmail = (email: string) => {
    return email.includes("@") && email.length > 5
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!email.trim()) {
      setError(t('auth.validation.email_required'))
      return
    }

    if (!validateEmail(email)) {
      setError(t('auth.validation.email_invalid'))
      return
    }

    setIsLoading(true)

    try {
      await authService.forgotPassword(email)
      setIsEmailSent(true)
    } catch (error: any) {
      setError(error.message || t('auth.forgot_password_error'))
    } finally {
      setIsLoading(false)
    }
  }

  if (isEmailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <CardTitle className="text-2xl font-bold">{t('auth.check_email')}</CardTitle>
            <CardDescription>{t('auth.reset_link_sent', { email })}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 space-y-2">
              <p>• {t('auth.click_link_reset')}</p>
              <p>• {t('auth.check_spam_folder')}</p>
            </div>
            <Button asChild className="w-full">
              <Link href={`/${locale}/login`}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t('auth.back_to_login')}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">{t('auth.reset_password')}</CardTitle>
          <CardDescription className="text-center">
            {t('auth.enter_email_reset')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('auth.email_address')}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder={t('auth.enter_registered_email')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`pl-10 ${error ? "border-red-500" : ""}`}
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? t('auth.sending_reset_link') : t('auth.send_reset_link')}
            </Button>

            <Button asChild variant="ghost" className="w-full">
              <Link href={`/${locale}/login`}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t('auth.back_to_login')}
              </Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
