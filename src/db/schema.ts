import {
  pgTable,
  text,
  boolean,
  timestamp,
  integer,
  doublePrecision,
  bigint,
  uuid,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ============================================================================
// AUTHENTICATION & USER TABLES (Better Auth + Tinig-Dinig Profile Extensions)
// ============================================================================

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    username: text("username").unique(),
    displayUsername: text("display_username"),
    role: text("role").notNull().default("student"), // "student" | "admin"
    banned: boolean("banned").notNull().default(false),
    banReason: text("ban_reason"),
    banExpires: timestamp("ban_expires", { withTimezone: true }),
    // Tinig-Dinig Student & Preferences fields
    studentId: text("student_id").unique(),
    accountStatus: text("account_status").notNull().default("active"), // "active" | "deactivated"
    gradeOrSection: text("grade_or_section"),
    assignedAdminId: text("assigned_admin_id"),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
    recoveryCodeHash: text("recovery_code_hash"),
    preferredFontSize: integer("preferred_font_size").notNull().default(18),
    preferredLineSpacing: text("preferred_line_spacing").notNull().default("relaxed"), // "compact" | "normal" | "relaxed" | "loose"
    emailNotifications: boolean("email_notifications").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("user_role_idx").on(t.role),
    index("user_status_idx").on(t.accountStatus),
    index("user_assigned_admin_idx").on(t.assignedAdminId),
    index("user_created_at_idx").on(t.createdAt),
  ]
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [index("session_user_id_idx").on(t.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)]
);

// ============================================================================
// GENRES, MEDIA FILES, LITERARY PIECES & TRANSCRIPTS
// ============================================================================

export const genres = pgTable(
  "genres",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull().unique(),
    description: text("description").notNull(),
    iconKey: text("icon_key").notNull().default("book-open"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("genres_sort_idx").on(t.sortOrder)]
);

export const mediaFiles = pgTable(
  "media_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    url: text("url").notNull(),
    pathname: text("pathname").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull().default(0),
    durationSeconds: doublePrecision("duration_seconds"),
    mediaKind: text("media_kind").notNull(), // "audio" | "video" | "cover"
    uploadedById: text("uploaded_by_id").references(() => user.id, { onDelete: "set null" }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("media_files_kind_idx").on(t.mediaKind),
    index("media_files_pathname_idx").on(t.pathname),
  ]
);

export const literaryPieces = pgTable(
  "literary_pieces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    authorOrSource: text("author_or_source").notNull(),
    genreId: uuid("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "restrict" }),
    description: text("description").notNull(),
    publicationInfo: text("publication_info"),
    keywords: text("keywords").notNull().default(""),
    contentType: text("content_type").notNull(), // "audio" | "video" | "text"
    mediaFileId: uuid("media_file_id").references(() => mediaFiles.id, { onDelete: "set null" }),
    coverMediaFileId: uuid("cover_media_file_id").references(() => mediaFiles.id, {
      onDelete: "set null",
    }),
    coverImageUrl: text("cover_image_url"),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    status: text("status").notNull().default("draft"), // "draft" | "published" | "archived"
    isFeatured: boolean("is_featured").notNull().default(false),
    isPublicSample: boolean("is_public_sample").notNull().default(false),
    language: text("language").notNull().default("fil"),
    createdById: text("created_by_id").references(() => user.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("pieces_status_deleted_idx").on(t.status, t.deletedAt),
    index("pieces_genre_idx").on(t.genreId),
    index("pieces_content_type_idx").on(t.contentType),
    index("pieces_published_at_idx").on(t.publishedAt),
    index("pieces_featured_idx").on(t.isFeatured),
  ]
);

export const transcripts = pgTable(
  "transcripts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pieceId: uuid("piece_id")
      .notNull()
      .unique()
      .references(() => literaryPieces.id, { onDelete: "cascade" }),
    rawGeneratedText: text("raw_generated_text"),
    content: text("content").notNull().default(""),
    verificationStatus: text("verification_status").notNull().default("manual"), // "generated" | "edited" | "verified" | "manual" | "failed"
    sttProvider: text("stt_provider"),
    sttModel: text("stt_model"),
    detectedLanguage: text("detected_language"),
    sttError: text("stt_error"),
    verifiedById: text("verified_by_id").references(() => user.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("transcripts_piece_idx").on(t.pieceId)]
);

export const transcriptSegments = pgTable(
  "transcript_segments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transcriptId: uuid("transcript_id")
      .notNull()
      .references(() => transcripts.id, { onDelete: "cascade" }),
    pieceId: uuid("piece_id")
      .notNull()
      .references(() => literaryPieces.id, { onDelete: "cascade" }),
    segmentIndex: integer("segment_index").notNull(),
    paragraphIndex: integer("paragraph_index").notNull().default(0),
    startSeconds: doublePrecision("start_seconds").notNull().default(0),
    endSeconds: doublePrecision("end_seconds").notNull().default(0),
    text: text("text").notNull(),
  },
  (t) => [
    index("transcript_segments_piece_order_idx").on(t.pieceId, t.segmentIndex),
    index("transcript_segments_transcript_idx").on(t.transcriptId),
  ]
);

// ============================================================================
// LISTENING HISTORY, PLAYBACK SESSIONS, RATINGS/REVIEWS & FAVORITES
// ============================================================================

export const listeningHistory = pgTable(
  "listening_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pieceId: uuid("piece_id")
      .notNull()
      .references(() => literaryPieces.id, { onDelete: "cascade" }),
    lastPositionSeconds: doublePrecision("last_position_seconds").notNull().default(0),
    maxPositionSeconds: doublePrecision("max_position_seconds").notNull().default(0),
    totalListenedSeconds: integer("total_listened_seconds").notNull().default(0),
    progressPercent: integer("progress_percent").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("listening_history_student_piece_uidx").on(t.studentId, t.pieceId),
    index("listening_history_student_accessed_idx").on(t.studentId, t.lastAccessedAt),
    index("listening_history_piece_idx").on(t.pieceId),
  ]
);

export const listeningSessions = pgTable(
  "listening_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pieceId: uuid("piece_id")
      .notNull()
      .references(() => literaryPieces.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }).notNull().defaultNow(),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    startPositionSeconds: doublePrecision("start_position_seconds").notNull().default(0),
    endPositionSeconds: doublePrecision("end_position_seconds").notNull().default(0),
    progressPercent: integer("progress_percent").notNull().default(0),
    completedInSession: boolean("completed_in_session").notNull().default(false),
  },
  (t) => [
    index("listening_sessions_student_idx").on(t.studentId, t.startedAt),
    index("listening_sessions_piece_idx").on(t.pieceId, t.startedAt),
    index("listening_sessions_started_at_idx").on(t.startedAt),
  ]
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pieceId: uuid("piece_id")
      .notNull()
      .references(() => literaryPieces.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    moderationStatus: text("moderation_status").notNull().default("approved"), // "approved" | "hidden"
    moderatedById: text("moderated_by_id").references(() => user.id, { onDelete: "set null" }),
    moderationNote: text("moderation_note"),
    moderatedAt: timestamp("moderated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("reviews_student_piece_uidx").on(t.studentId, t.pieceId),
    index("reviews_piece_status_idx").on(t.pieceId, t.moderationStatus),
    index("reviews_created_at_idx").on(t.createdAt),
  ]
);

export const favorites = pgTable(
  "favorites",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pieceId: uuid("piece_id")
      .notNull()
      .references(() => literaryPieces.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("favorites_student_piece_uidx").on(t.studentId, t.pieceId),
    index("favorites_student_idx").on(t.studentId),
  ]
);

// ============================================================================
// ANNOUNCEMENTS, NOTIFICATIONS & ADMIN ACTIVITY LOGS
// ============================================================================

export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    targetGroup: text("target_group").notNull().default("all_students"), // "all_students" | "active_students"
    createdById: text("created_by_id").references(() => user.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("announcements_published_at_idx").on(t.publishedAt)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "new_piece" | "announcement" | "platform_update" | "new_student" | "new_review" | "system"
    title: text("title").notNull(),
    message: text("message").notNull(),
    linkUrl: text("link_url"),
    announcementId: uuid("announcement_id").references(() => announcements.id, {
      onDelete: "cascade",
    }),
    pieceId: uuid("piece_id").references(() => literaryPieces.id, { onDelete: "cascade" }),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notifications_user_read_idx").on(t.userId, t.isRead, t.createdAt),
  ]
);

export const adminActivityLogs = pgTable(
  "admin_activity_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: text("admin_id").references(() => user.id, { onDelete: "set null" }),
    adminName: text("admin_name").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    entityLabel: text("entity_label").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("admin_logs_created_at_idx").on(t.createdAt),
    index("admin_logs_admin_idx").on(t.adminId),
    index("admin_logs_entity_idx").on(t.entityType),
  ]
);

// ============================================================================
// RELATIONS
// ============================================================================

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  listeningHistory: many(listeningHistory),
  listeningSessions: many(listeningSessions),
  reviews: many(reviews),
  favorites: many(favorites),
  notifications: many(notifications),
}));

export const genresRelations = relations(genres, ({ many }) => ({
  pieces: many(literaryPieces),
}));

export const literaryPiecesRelations = relations(literaryPieces, ({ one, many }) => ({
  genre: one(genres, {
    fields: [literaryPieces.genreId],
    references: [genres.id],
  }),
  mediaFile: one(mediaFiles, {
    fields: [literaryPieces.mediaFileId],
    references: [mediaFiles.id],
    relationName: "pieceMedia",
  }),
  coverMediaFile: one(mediaFiles, {
    fields: [literaryPieces.coverMediaFileId],
    references: [mediaFiles.id],
    relationName: "pieceCover",
  }),
  transcript: one(transcripts, {
    fields: [literaryPieces.id],
    references: [transcripts.pieceId],
  }),
  segments: many(transcriptSegments),
  history: many(listeningHistory),
  sessions: many(listeningSessions),
  reviews: many(reviews),
  favorites: many(favorites),
}));

export const transcriptsRelations = relations(transcripts, ({ one, many }) => ({
  piece: one(literaryPieces, {
    fields: [transcripts.pieceId],
    references: [literaryPieces.id],
  }),
  segments: many(transcriptSegments),
}));

export const transcriptSegmentsRelations = relations(transcriptSegments, ({ one }) => ({
  transcript: one(transcripts, {
    fields: [transcriptSegments.transcriptId],
    references: [transcripts.id],
  }),
  piece: one(literaryPieces, {
    fields: [transcriptSegments.pieceId],
    references: [literaryPieces.id],
  }),
}));

export const listeningHistoryRelations = relations(listeningHistory, ({ one }) => ({
  student: one(user, {
    fields: [listeningHistory.studentId],
    references: [user.id],
  }),
  piece: one(literaryPieces, {
    fields: [listeningHistory.pieceId],
    references: [literaryPieces.id],
  }),
}));

export const listeningSessionsRelations = relations(listeningSessions, ({ one }) => ({
  student: one(user, {
    fields: [listeningSessions.studentId],
    references: [user.id],
  }),
  piece: one(literaryPieces, {
    fields: [listeningSessions.pieceId],
    references: [literaryPieces.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  student: one(user, {
    fields: [reviews.studentId],
    references: [user.id],
  }),
  piece: one(literaryPieces, {
    fields: [reviews.pieceId],
    references: [literaryPieces.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  student: one(user, {
    fields: [favorites.studentId],
    references: [user.id],
  }),
  piece: one(literaryPieces, {
    fields: [favorites.pieceId],
    references: [literaryPieces.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(user, {
    fields: [notifications.userId],
    references: [user.id],
  }),
  announcement: one(announcements, {
    fields: [notifications.announcementId],
    references: [announcements.id],
  }),
  piece: one(literaryPieces, {
    fields: [notifications.pieceId],
    references: [literaryPieces.id],
  }),
}));
