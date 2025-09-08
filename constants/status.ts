// Chapter and Module Status Constants
export const CHAPTER_STATUS = {
  NOT_STARTED: "NOT_STARTED",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED"
} as const

export const MODULE_STATUS = {
  NOT_STARTED: "NOT_STARTED",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED"
} as const

export const QUIZ_STATUS = {
  NOT_STARTED: "NOT_STARTED",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED"
} as const

// Session Status Constants
export const SESSION_STATUS = {
  ACTIVE: "active",
  IN_PROGRESS: "in_progress",
  COMPLETED: "COMPLETED",
  ENDED: "ended"
} as const

// AI Verification Status
export const AI_VERIFICATION_STATUS = {
  PENDING: "pending",
  COMPLETED: "completed"
} as const

// Question Types
export const QUESTION_TYPES = {
  SINGLE_SELECT: "SINGLE_SELECT",
  MULTI_SELECT: "MULTI_SELECT",
  SCENARIO_BASED: "SCENARIO_BASED"
} as const

// User Roles
export const USER_ROLES = {
  STUDENT: "student",
  PROFESSOR: "professor",
  SUPERVISOR: "supervisor"
} as const
