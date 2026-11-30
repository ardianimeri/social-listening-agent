import type { LeadStatus, LifeEvent, Platform } from "@/generated/prisma/enums";

export const LIFE_EVENT_LABELS: Record<LifeEvent, string> = {
  NEW_BABY: "New baby",
  NEW_HOME: "New home",
  BEREAVEMENT: "Bereavement",
  NEW_BUSINESS: "New business",
  MARRIAGE: "Marriage",
  OTHER: "Other",
  NONE: "None",
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  BLUESKY: "Bluesky",
  MASTODON: "Mastodon",
  REDDIT: "Reddit",
};

export const STATUS_LABELS: Record<LeadStatus, string> = {
  PENDING: "Needs review",
  APPROVED: "Approved",
  CONTACTED: "Sent manually",
  REJECTED: "Rejected",
};
