// Registry of all platform adapters we support.
// To add a platform: write its adapter file, then add one line here.
import type { Platform } from "@/generated/prisma/enums";
import type { SourceAdapter } from "./types";
import { blueskyAdapter } from "./bluesky";

export const adapters: Partial<Record<Platform, SourceAdapter>> = {
  BLUESKY: blueskyAdapter,
};
