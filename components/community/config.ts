export interface CommunityConfig {
  userRole: 'STUDENT' | 'PROFESSOR'
  allowedRoles: string[]
  showForum: boolean
  showChat: boolean
  showUserManagement: boolean
  forumPosts?: any[]
  onCreatePost?: () => void
}

export const createStudentConfig = (): CommunityConfig => ({
  userRole: 'STUDENT',
  allowedRoles: ['STUDENT', 'PROFESSOR'],
  showForum: true,
  showChat: true,
  showUserManagement: false
})

export const createProfessorConfig = (): CommunityConfig => ({
  userRole: 'PROFESSOR',
  allowedRoles: ['STUDENT', 'PROFESSOR'],
  showForum: true,
  showChat: true,
  showUserManagement: true
})