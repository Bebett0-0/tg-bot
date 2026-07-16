-- Add admin_id column to bots table
-- This allows storing the admin Telegram ID for each bot

ALTER TABLE bots ADD COLUMN IF NOT EXISTS admin_id BIGINT;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_bots_admin ON bots(admin_id);

-- Add RLS policy for the new column
-- (if RLS is enabled, this column will be accessible)