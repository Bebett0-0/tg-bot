-- Fix RLS policies for bot operations
-- Execute this in Supabase SQL Editor

-- Add missing policies for conversations, messages, bot_actions, integrations
CREATE POLICY IF NOT EXISTS "conversations full access" ON conversations FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "messages full access" ON messages FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "bot_actions full access" ON bot_actions FOR ALL USING (true);
CREATE POLICY IF NOT EXISTS "integrations full access" ON integrations FOR ALL USING (true);

-- Alternative: Disable RLS on these tables (not recommended for production)
-- ALTER TABLE conversations DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE messages DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE bot_actions DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE integrations DISABLE ROW LEVEL SECURITY;