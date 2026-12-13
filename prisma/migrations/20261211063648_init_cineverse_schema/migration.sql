-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('MOVIE', 'TV');

-- CreateEnum
CREATE TYPE "MediaPreference" AS ENUM ('ALL', 'MOVIE', 'TV');

-- CreateEnum
CREATE TYPE "ReviewInteractionType" AS ENUM ('LIKE', 'HELPFUL');

-- CreateEnum
CREATE TYPE "CommentInteractionType" AS ENUM ('LIKE');

-- CreateEnum
CREATE TYPE "DiscussionCategory" AS ENUM ('GENERAL_DISCUSSION', 'THEORIES_AND_PREDICTIONS', 'ENDING_EXPLAINED', 'CHARACTERS_AND_CASTING', 'RECOMMENDATIONS', 'NEWS_AND_ANNOUNCEMENTS');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('REVIEW', 'DISCUSSION', 'RATING', 'WATCHLIST', 'FAVOURITE', 'LIKE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "bio" TEXT NOT NULL DEFAULT '',
    "avatar" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "preferredGenres" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "preferredLanguages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferredDecades" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferredMediaType" "MediaPreference" NOT NULL DEFAULT 'ALL',
    "preferredRegion" TEXT NOT NULL DEFAULT 'IN',
    "minimumRating" DOUBLE PRECISION NOT NULL DEFAULT 7.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatchlistItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WatchlistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favourite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favourite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatchedTitle" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "watchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WatchedTitle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserRating" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "rating" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserRating_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "rating" INTEGER,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "containsSpoilers" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewInteraction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "interactionType" "ReviewInteractionType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Discussion" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "category" "DiscussionCategory" NOT NULL DEFAULT 'GENERAL_DISCUSSION',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "containsSpoilers" BOOLEAN NOT NULL DEFAULT false,
    "tmdbId" INTEGER,
    "mediaType" "MediaType",
    "associatedTitleName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Discussion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscussionComment" (
    "id" TEXT NOT NULL,
    "discussionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentCommentId" TEXT,
    "content" TEXT NOT NULL,
    "containsSpoilers" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscussionComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommentInteraction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "commentId" TEXT NOT NULL,
    "interactionType" "CommentInteractionType" NOT NULL DEFAULT 'LIKE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommentInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityType" "ActivityType" NOT NULL,
    "tmdbId" INTEGER,
    "mediaType" "MediaType",
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReleaseReminder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "releaseDate" TIMESTAMP(3) NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReleaseReminder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_key" ON "UserPreference"("userId");

-- CreateIndex
CREATE INDEX "WatchlistItem_userId_createdAt_idx" ON "WatchlistItem"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "WatchlistItem_tmdbId_mediaType_idx" ON "WatchlistItem"("tmdbId", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "WatchlistItem_userId_tmdbId_mediaType_key" ON "WatchlistItem"("userId", "tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "Favourite_userId_createdAt_idx" ON "Favourite"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Favourite_tmdbId_mediaType_idx" ON "Favourite"("tmdbId", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "Favourite_userId_tmdbId_mediaType_key" ON "Favourite"("userId", "tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "WatchedTitle_userId_watchedAt_idx" ON "WatchedTitle"("userId", "watchedAt");

-- CreateIndex
CREATE INDEX "WatchedTitle_tmdbId_mediaType_idx" ON "WatchedTitle"("tmdbId", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "WatchedTitle_userId_tmdbId_mediaType_key" ON "WatchedTitle"("userId", "tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "UserRating_tmdbId_mediaType_idx" ON "UserRating"("tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "UserRating_userId_updatedAt_idx" ON "UserRating"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserRating_userId_tmdbId_mediaType_key" ON "UserRating"("userId", "tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "UserReview_tmdbId_mediaType_createdAt_idx" ON "UserReview"("tmdbId", "mediaType", "createdAt");

-- CreateIndex
CREATE INDEX "UserReview_userId_createdAt_idx" ON "UserReview"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserReview_userId_tmdbId_mediaType_key" ON "UserReview"("userId", "tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "ReviewInteraction_reviewId_interactionType_idx" ON "ReviewInteraction"("reviewId", "interactionType");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewInteraction_userId_reviewId_interactionType_key" ON "ReviewInteraction"("userId", "reviewId", "interactionType");

-- CreateIndex
CREATE INDEX "Discussion_category_createdAt_idx" ON "Discussion"("category", "createdAt");

-- CreateIndex
CREATE INDEX "Discussion_tmdbId_mediaType_idx" ON "Discussion"("tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "Discussion_userId_createdAt_idx" ON "Discussion"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionComment_discussionId_createdAt_idx" ON "DiscussionComment"("discussionId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscussionComment_parentCommentId_idx" ON "DiscussionComment"("parentCommentId");

-- CreateIndex
CREATE INDEX "DiscussionComment_userId_createdAt_idx" ON "DiscussionComment"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CommentInteraction_commentId_interactionType_idx" ON "CommentInteraction"("commentId", "interactionType");

-- CreateIndex
CREATE UNIQUE INDEX "CommentInteraction_userId_commentId_interactionType_key" ON "CommentInteraction"("userId", "commentId", "interactionType");

-- CreateIndex
CREATE INDEX "UserActivity_userId_createdAt_idx" ON "UserActivity"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UserActivity_activityType_createdAt_idx" ON "UserActivity"("activityType", "createdAt");

-- CreateIndex
CREATE INDEX "ReleaseReminder_userId_isEnabled_releaseDate_idx" ON "ReleaseReminder"("userId", "isEnabled", "releaseDate");

-- CreateIndex
CREATE UNIQUE INDEX "ReleaseReminder_userId_tmdbId_mediaType_key" ON "ReleaseReminder"("userId", "tmdbId", "mediaType");

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchedTitle" ADD CONSTRAINT "WatchedTitle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRating" ADD CONSTRAINT "UserRating_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserReview" ADD CONSTRAINT "UserReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewInteraction" ADD CONSTRAINT "ReviewInteraction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewInteraction" ADD CONSTRAINT "ReviewInteraction_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "UserReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Discussion" ADD CONSTRAINT "Discussion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionComment" ADD CONSTRAINT "DiscussionComment_discussionId_fkey" FOREIGN KEY ("discussionId") REFERENCES "Discussion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionComment" ADD CONSTRAINT "DiscussionComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscussionComment" ADD CONSTRAINT "DiscussionComment_parentCommentId_fkey" FOREIGN KEY ("parentCommentId") REFERENCES "DiscussionComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommentInteraction" ADD CONSTRAINT "CommentInteraction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommentInteraction" ADD CONSTRAINT "CommentInteraction_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "DiscussionComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserActivity" ADD CONSTRAINT "UserActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseReminder" ADD CONSTRAINT "ReleaseReminder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- CheckConstraints (enforce 1..10 rating invariants at database level)
ALTER TABLE "UserRating" ADD CONSTRAINT "UserRating_rating_check" CHECK ("rating" >= 1 AND "rating" <= 10);
ALTER TABLE "UserReview" ADD CONSTRAINT "UserReview_rating_check" CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 10));
