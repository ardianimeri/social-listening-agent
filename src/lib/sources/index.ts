import type { Platform } from "@/generated/prisma/enums";
import type { SourceAdapter } from "./types";
import { blueskyAdapter } from "./bluesky";

export const adapters: Partial<Record<Platform, SourceAdapter>> = {
  BLUESKY: blueskyAdapter,
};
