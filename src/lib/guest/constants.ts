export const GUEST_SESSION_COOKIE = "guest_session_id";
export const GUEST_TIMEZONE_COOKIE = "guest_timezone";

// Counts failed attempts to move guest data to an account
export const GUEST_CLAIM_FAILURES_COOKIE = "guest_claim_failures";

export const GUEST_SESSION_TTL_DAYS = 30;

// After this many failures in a row, wait before trying the move again
export const GUEST_CLAIM_MAX_FAILURES = 3;
export const GUEST_CLAIM_PAUSE_SECONDS = 60;

export const DEFAULT_TIMEZONE = "America/Sao_Paulo";

export const GUEST_DAILY_LIMIT_ERROR = "Guest daily task limit reached";

export const GUEST_QUOTAS = {
  dailyTasksPerDay: 20,
  recurringTasksTotal: 5,
} as const;
