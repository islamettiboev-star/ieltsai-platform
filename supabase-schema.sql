-- ============================================
-- IELTS AI Platform - Supabase Database Schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================== USERS TABLE ====================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE,
    name TEXT NOT NULL,
    photo_url TEXT,
    provider TEXT DEFAULT 'email',
    provider_id TEXT,
    role TEXT DEFAULT 'user' CHECK (role IN ('owner', 'admin', 'moderator', 'user')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_provider_id ON users(provider_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ==================== INVITES TABLE ====================
CREATE TABLE IF NOT EXISTS invites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    room_name TEXT NOT NULL,
    created_by TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invites_code ON invites(code);
CREATE INDEX IF NOT EXISTS idx_invites_active ON invites(is_active);

-- ==================== VIDEOS TABLE ====================
CREATE TABLE IF NOT EXISTS videos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT,
    category TEXT DEFAULT 'general',
    uploaded_by TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_videos_category ON videos(category);
CREATE INDEX IF NOT EXISTS idx_videos_uploaded_by ON videos(uploaded_by);

-- ==================== CHAT HISTORY TABLE ====================
CREATE TABLE IF NOT EXISTS chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    message TEXT NOT NULL,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_history_user_id ON chat_history(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_history_created_at ON chat_history(created_at);

-- ==================== TEST RESULTS TABLE ====================
CREATE TABLE IF NOT EXISTS test_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    test_type TEXT NOT NULL CHECK (test_type IN ('reading', 'listening', 'writing', 'speaking')),
    band_score DECIMAL(3,1) NOT NULL,
    details JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_results_user_id ON test_results(user_id);
CREATE INDEX IF NOT EXISTS idx_test_results_type ON test_results(test_type);

-- ==================== STORAGE BUCKETS ====================
-- Create storage bucket for videos (run in Supabase Dashboard → Storage)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('videos', 'videos', true);

-- ==================== ROW LEVEL SECURITY (RLS) ====================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY "Users can read own data" ON users
    FOR SELECT USING (auth.uid()::text = id::text);

-- Public read for invites (to validate)
CREATE POLICY "Public can read active invites" ON invites
    FOR SELECT USING (is_active = true AND expires_at > NOW());

-- Only owners can create invites
CREATE POLICY "Owners can create invites" ON invites
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = created_by AND role = 'owner'
        )
    );

-- Only owners can upload videos
CREATE POLICY "Owners can upload videos" ON videos
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = uploaded_by AND role = 'owner'
        )
    );

-- Users can read their own chat history
CREATE POLICY "Users can read own chat" ON chat_history
    FOR SELECT USING (user_id = auth.uid()::text);

-- Users can read their own test results
CREATE POLICY "Users can read own results" ON test_results
    FOR SELECT USING (user_id = auth.uid()::text);

-- ==================== FUNCTIONS ====================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==================== INITIAL DATA ====================
-- Insert owner user (optional - can be created via API)
-- INSERT INTO users (email, name, role) 
-- VALUES ('islamettiboev@gmail.com', 'Owner', 'owner')
-- ON CONFLICT (email) DO UPDATE SET role = 'owner';

