"use client"

import { CommunityProvider, CommunityLayout } from '@/components/community'
import { createStudentConfig } from '@/components/community/config'
import { useParams } from 'next/navigation'

export default function SharedCommunityPage() {
  const params = useParams()
  const locale = params.locale as string

  // You can determine the user role from your auth context or props
  const config = createStudentConfig()

  return (
    <CommunityProvider
      userRole={config.userRole}
      allowedRoles={config.allowedRoles}
      showForum={config.showForum}
      showChat={config.showChat}
      showUserManagement={config.showUserManagement}
    >
      <CommunityLayout locale={locale} />
    </CommunityProvider>
  )
}