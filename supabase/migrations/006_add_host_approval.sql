-- =============================================
-- Migration: Host-Approval Join mode
-- =============================================
-- Adds an opt-in room setting that makes the Host approve every join request
-- before the newcomer can see the room (topics, participants, votes).
--
-- Data model:
--   rooms.require_approval   -> the room is in "approval mode"
--   participants.status      -> 'pending' (waiting for the Host),
--                               'approved' (full member) or 'rejected' (Host said no)
--
-- Existing rows are back-filled with 'approved' by the column defaults, so
-- rooms created before this migration keep working exactly as before.
--
-- NOTE ON ENFORCEMENT: every RLS policy in 001_initial_schema.sql is permissive
-- (USING / WITH CHECK (true)) and the app talks to Supabase directly with the
-- anon key, so `status` is enforced by the application, not by the database.
-- Server-enforced approval needs Supabase Auth (per-user JWT) plus tightened
-- policies, which is tracked separately from this feature.

ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS require_approval BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE participants
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved'
    CHECK (status IN ('pending', 'approved', 'rejected'));

-- The Host polls "who is waiting for me?" and the roster filters approved rows
CREATE INDEX IF NOT EXISTS idx_participants_room_status ON participants(room_id, status);

-- Realtime already publishes the participants table (002_enable_realtime.sql),
-- so INSERT/UPDATE on participants.status reaches both the Host and the
-- waiting participant without any further publication changes.
