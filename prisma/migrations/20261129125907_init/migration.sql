-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('BLUESKY', 'MASTODON', 'REDDIT');

-- CreateEnum
CREATE TYPE "SearchStatus" AS ENUM ('RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "LifeEvent" AS ENUM ('NEW_BABY', 'NEW_HOME', 'BEREAVEMENT', 'NEW_BUSINESS', 'MARRIAGE', 'OTHER', 'NONE');

-- CreateEnum
CREATE TYPE "Sensitivity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('PENDING', 'APPROVED', 'CONTACTED', 'REJECTED');

-- CreateTable
CREATE TABLE "Search" (
    "id" TEXT NOT NULL,
    "keywords" TEXT[],
    "platforms" "Platform"[],
    "status" "SearchStatus" NOT NULL DEFAULT 'RUNNING',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Search_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "searchId" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "externalId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "authorHandle" TEXT NOT NULL,
    "authorName" TEXT,
    "authorAvatar" TEXT,
    "content" TEXT NOT NULL,
    "postedAt" TIMESTAMP(3) NOT NULL,
    "matchedKeyword" TEXT,
    "analyzedAt" TIMESTAMP(3),
    "isRelevant" BOOLEAN,
    "lifeEvent" "LifeEvent",
    "confidence" DOUBLE PRECISION,
    "sensitivity" "Sensitivity",
    "reasoning" TEXT,
    "suggestedReply" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'PENDING',
    "finalReply" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockedAuthor" (
    "id" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "handle" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockedAuthor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Lead_searchId_idx" ON "Lead"("searchId");

-- CreateIndex
CREATE INDEX "Lead_status_idx" ON "Lead"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Lead_platform_externalId_key" ON "Lead"("platform", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "BlockedAuthor_platform_handle_key" ON "BlockedAuthor"("platform", "handle");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_searchId_fkey" FOREIGN KEY ("searchId") REFERENCES "Search"("id") ON DELETE CASCADE ON UPDATE CASCADE;
