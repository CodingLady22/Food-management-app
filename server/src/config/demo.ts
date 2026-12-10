// Single source of truth for how the Guest (demo) user is identified.
// Constants only — no env import — so the seed script can use it before DEMO_USER_ID exists.
// Feature 14's nightly cron must reuse findDemoUser() from auth.service.ts, not re-derive this.
export const GUEST_EMAIL = "guest@intellipantry.app";
export const GUEST_USERNAME = "Guest";

// Emails are stored trimmed + lowercased, so a plain comparison is enough. Drives PublicUser.isDemo.
export const isDemoEmail = (email: string): boolean => email === GUEST_EMAIL;
