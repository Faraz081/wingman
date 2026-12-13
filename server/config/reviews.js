// Review rules, used by the API. The database repeats the hard limits
// (rating 1–5, comment ≤ 500) as a last line of defence.
export const REVIEW_WINDOW_DAYS = 7 // customer can rate up to 7 days after completion
export const REVIEW_COMMENT_MAX = 500