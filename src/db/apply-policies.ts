import { config } from "dotenv";
config({ path: ".env.local" });

import { sql } from "drizzle-orm";
import { getDb, getPool } from "./index";

async function main() {
  const db = getDb();

  // Add defensive PostgreSQL CHECK constraints (idempotent)
  const statements = [
    `DO $$ BEGIN
      ALTER TABLE literary_pieces ADD CONSTRAINT chk_piece_content_type CHECK (content_type IN ('audio', 'video', 'text'));
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    `DO $$ BEGIN
      ALTER TABLE literary_pieces ADD CONSTRAINT chk_piece_status CHECK (status IN ('draft', 'published', 'archived'));
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    `DO $$ BEGIN
      ALTER TABLE reviews ADD CONSTRAINT chk_review_rating CHECK (rating >= 1 AND rating <= 5);
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    `DO $$ BEGIN
      ALTER TABLE reviews ADD CONSTRAINT chk_review_moderation_status CHECK (moderation_status IN ('approved', 'hidden'));
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    `DO $$ BEGIN
      ALTER TABLE listening_history ADD CONSTRAINT chk_history_progress CHECK (progress_percent >= 0 AND progress_percent <= 100);
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    `DO $$ BEGIN
      ALTER TABLE "user" ADD CONSTRAINT chk_user_role CHECK (role IN ('student', 'admin'));
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    `DO $$ BEGIN
      ALTER TABLE "user" ADD CONSTRAINT chk_user_account_status CHECK (account_status IN ('active', 'deactivated'));
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    // Enable Row-Level Security policies on student-private & administrative tables
    `ALTER TABLE listening_history ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE listening_sessions ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tinig_dinig_history_owner_or_admin ON listening_history;`,
    `CREATE POLICY tinig_dinig_history_owner_or_admin ON listening_history
      USING (
        current_setting('app.current_user_role', true) = 'admin'
        OR student_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_user_id', true) IS NULL
      );`,
    `DROP POLICY IF EXISTS tinig_dinig_sessions_owner_or_admin ON listening_sessions;`,
    `CREATE POLICY tinig_dinig_sessions_owner_or_admin ON listening_sessions
      USING (
        current_setting('app.current_user_role', true) = 'admin'
        OR student_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_user_id', true) IS NULL
      );`,
    `DROP POLICY IF EXISTS tinig_dinig_favorites_owner ON favorites;`,
    `CREATE POLICY tinig_dinig_favorites_owner ON favorites
      USING (
        student_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_user_id', true) IS NULL
      );`,
    `DROP POLICY IF EXISTS tinig_dinig_notifications_owner ON notifications;`,
    `CREATE POLICY tinig_dinig_notifications_owner ON notifications
      USING (
        user_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_user_id', true) IS NULL
      );`,
    `DROP POLICY IF EXISTS tinig_dinig_reviews_read_or_owner ON reviews;`,
    `CREATE POLICY tinig_dinig_reviews_read_or_owner ON reviews
      USING (
        moderation_status = 'approved'
        OR current_setting('app.current_user_role', true) = 'admin'
        OR student_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_user_id', true) IS NULL
      );`,
    `DROP POLICY IF EXISTS tinig_dinig_admin_logs_policy ON admin_activity_logs;`,
    `CREATE POLICY tinig_dinig_admin_logs_policy ON admin_activity_logs
      USING (
        current_setting('app.current_user_role', true) = 'admin'
        OR current_setting('app.current_user_role', true) IS NULL
      );`,
  ];

  for (const stmt of statements) {
    await db.execute(sql.raw(stmt));
  }

  console.log("Applied PostgreSQL CHECK constraints and RLS policies successfully.");
  await getPool().end();
}

main().catch(async (err) => {
  console.error("Failed to apply policies:", err);
  await getPool().end();
  process.exit(1);
});
