"use client"

import { CommunityProvider, CommunityLayout } from '@/components/community'
import { createStudentConfig } from '@/components/community/config'
import { useParams, useSearchParams } from 'next/navigation'

export default function CommunityPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const locale = params.locale as string

  // You can determine the user role from your auth context or props
  // For now, using student config - you can make this dynamic based on user role
  const config = createStudentConfig()

  return (
    <CommunityProvider
      userRole={config.userRole}
      allowedRoles={config.allowedRoles}
      showForum={config.showForum}
      showChat={config.showChat}
      showUserManagement={config.showUserManagement}
      initialTab={searchParams.get('tab') || 'forum'}
    >
      <CommunityLayout locale={locale} />
    </CommunityProvider>
  )
}
