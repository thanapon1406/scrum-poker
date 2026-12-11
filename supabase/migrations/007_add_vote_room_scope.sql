-- Migration 007: scope votes to their room
-- ---------------------------------------------------------------------------
-- Purpose: the Realtime channel subscribes to the `votes` table, and until now
-- that binding had no filter, so every connected client received INSERT frames
-- containing `vote_value` for *all* rooms on the project. The evaluation
-- criterion "no raw score appears in network payloads / WebSocket frames before
-- reveal" (proposal Table 3, dimension 2) cannot hold while that is true.
--
-- `votes` only carries `topic_id`, so a room-level filter needs a room column.
-- This migration adds it, backfills it from `topics`, and indexes it. Existing
-- behaviour is unchanged: the column is a scoping key, not new product scope.
--
-- Apply AFTER 006_add_host_approval.sql.

ALTER TABLE votes
  ADD COLUMN IF NOT EXISTS room_id UUID REFERENCES rooms(id) ON DELETE CASCADE;

-- Backfill from the owning topic. Idempotent: rows that already have a value
-- are left alone.
UPDATE votes v
SET room_id = t.room_id
FROM topics t
WHERE t.id = v.topic_id
  AND v.room_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_votes_room_id ON votes(room_id, topic_id);

COMMENT ON COLUMN votes.room_id IS
  'Denormalised owner used to scope realtime subscriptions; derived from topics.room_id.';
