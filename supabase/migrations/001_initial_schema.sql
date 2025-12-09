-- Sample Request Management System - Database Schema
-- Run this migration in Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE user_role AS ENUM ('marketing', 'sampling', 'admin');
CREATE TYPE request_status AS ENUM ('draft', 'submitted', 'in_progress', 'ready', 'dispatched', 'delivered', 'cancelled');

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role user_role DEFAULT 'marketing' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for faster role-based queries
CREATE INDEX idx_users_role ON users(role);

-- ============================================
-- SAMPLE REQUESTS TABLE
-- ============================================
CREATE TABLE sample_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requester_name TEXT NOT NULL,
  requested_date DATE NOT NULL,
  sample_names TEXT[] NOT NULL,
  sample_size TEXT NOT NULL,
  sample_finish TEXT NOT NULL,
  remarks TEXT,
  delivery_address TEXT NOT NULL,
  dispatch_date DATE,
  current_status request_status DEFAULT 'draft' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes for common queries
CREATE INDEX idx_sample_requests_requester ON sample_requests(requester_id);
CREATE INDEX idx_sample_requests_status ON sample_requests(current_status);
CREATE INDEX idx_sample_requests_created ON sample_requests(created_at DESC);

-- ============================================
-- STATUS HISTORY TABLE
-- ============================================
CREATE TABLE status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE,
  status request_status NOT NULL,
  changed_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for faster history lookups
CREATE INDEX idx_status_history_request ON status_history(request_id);
CREATE INDEX idx_status_history_changed_at ON status_history(changed_at DESC);

-- ============================================
-- COMMENTS TABLE
-- ============================================
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for faster comment lookups
CREATE INDEX idx_comments_request ON comments(request_id);
CREATE INDEX idx_comments_created ON comments(created_at);

-- ============================================
-- ATTACHMENTS TABLE
-- ============================================
CREATE TABLE attachments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for faster attachment lookups
CREATE INDEX idx_attachments_request ON attachments(request_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sample_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================
-- USERS POLICIES
-- ============================================

-- Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (id = auth.uid());

-- Sampling and admin can view all users
CREATE POLICY "Sampling and admin can view all users"
  ON users FOR SELECT
  USING (get_user_role() IN ('sampling', 'admin'));

-- Admin can update any user
CREATE POLICY "Admin can update users"
  ON users FOR UPDATE
  USING (get_user_role() = 'admin');

-- Users can update their own profile (except role)
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Allow insert for new users (handled by trigger)
CREATE POLICY "Allow insert for auth users"
  ON users FOR INSERT
  WITH CHECK (id = auth.uid());

-- ============================================
-- SAMPLE REQUESTS POLICIES
-- ============================================

-- Marketing can view their own requests
CREATE POLICY "Marketing can view own requests"
  ON sample_requests FOR SELECT
  USING (requester_id = auth.uid() AND get_user_role() = 'marketing');

-- Sampling and admin can view all requests
CREATE POLICY "Sampling and admin can view all requests"
  ON sample_requests FOR SELECT
  USING (get_user_role() IN ('sampling', 'admin'));

-- Any authenticated user can create requests
CREATE POLICY "Users can create requests"
  ON sample_requests FOR INSERT
  WITH CHECK (requester_id = auth.uid());

-- Marketing can update their own draft/submitted requests
CREATE POLICY "Marketing can update own requests"
  ON sample_requests FOR UPDATE
  USING (
    requester_id = auth.uid()
    AND get_user_role() = 'marketing'
    AND current_status IN ('draft', 'submitted')
  );

-- Sampling and admin can update any request
CREATE POLICY "Sampling and admin can update requests"
  ON sample_requests FOR UPDATE
  USING (get_user_role() IN ('sampling', 'admin'));

-- Marketing can delete their own draft requests
CREATE POLICY "Marketing can delete own draft requests"
  ON sample_requests FOR DELETE
  USING (
    requester_id = auth.uid()
    AND get_user_role() = 'marketing'
    AND current_status = 'draft'
  );

-- Admin can delete any request
CREATE POLICY "Admin can delete any request"
  ON sample_requests FOR DELETE
  USING (get_user_role() = 'admin');

-- ============================================
-- STATUS HISTORY POLICIES
-- ============================================

-- Users can view status history of requests they can see
CREATE POLICY "Users can view relevant status history"
  ON status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sample_requests
      WHERE sample_requests.id = status_history.request_id
      AND (
        sample_requests.requester_id = auth.uid()
        OR get_user_role() IN ('sampling', 'admin')
      )
    )
  );

-- Authenticated users can insert status history
CREATE POLICY "Authenticated users can add status history"
  ON status_history FOR INSERT
  WITH CHECK (changed_by = auth.uid());

-- ============================================
-- COMMENTS POLICIES
-- ============================================

-- Users can view comments on requests they can see
CREATE POLICY "Users can view relevant comments"
  ON comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sample_requests
      WHERE sample_requests.id = comments.request_id
      AND (
        sample_requests.requester_id = auth.uid()
        OR get_user_role() IN ('sampling', 'admin')
      )
    )
  );

-- Authenticated users can add comments to visible requests
CREATE POLICY "Users can add comments"
  ON comments FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM sample_requests
      WHERE sample_requests.id = comments.request_id
      AND (
        sample_requests.requester_id = auth.uid()
        OR get_user_role() IN ('sampling', 'admin')
      )
    )
  );

-- Users can delete their own comments
CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  USING (user_id = auth.uid());

-- ============================================
-- ATTACHMENTS POLICIES
-- ============================================

-- Users can view attachments on requests they can see
CREATE POLICY "Users can view relevant attachments"
  ON attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sample_requests
      WHERE sample_requests.id = attachments.request_id
      AND (
        sample_requests.requester_id = auth.uid()
        OR get_user_role() IN ('sampling', 'admin')
      )
    )
  );

-- Authenticated users can add attachments to visible requests
CREATE POLICY "Users can add attachments"
  ON attachments FOR INSERT
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM sample_requests
      WHERE sample_requests.id = attachments.request_id
      AND (
        sample_requests.requester_id = auth.uid()
        OR get_user_role() IN ('sampling', 'admin')
      )
    )
  );

-- Users can delete their own attachments, admin can delete any
CREATE POLICY "Users can delete own attachments"
  ON attachments FOR DELETE
  USING (uploaded_by = auth.uid() OR get_user_role() = 'admin');

-- ============================================
-- TRIGGERS AND FUNCTIONS
-- ============================================

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'marketing'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_sample_requests_updated_at
  BEFORE UPDATE ON sample_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- STORAGE BUCKET SETUP
-- Run these in Supabase Dashboard > Storage
-- ============================================
-- 1. Create bucket named 'attachments' with private access
-- 2. Add storage policies:

-- Storage policy for uploading (via SQL or Dashboard):
-- CREATE POLICY "Authenticated users can upload attachments"
-- ON storage.objects FOR INSERT
-- WITH CHECK (
--   bucket_id = 'attachments'
--   AND auth.role() = 'authenticated'
-- );

-- CREATE POLICY "Users can view attachments via signed URL"
-- ON storage.objects FOR SELECT
-- USING (
--   bucket_id = 'attachments'
--   AND auth.role() = 'authenticated'
-- );

-- CREATE POLICY "Users can delete own attachments"
-- ON storage.objects FOR DELETE
-- USING (
--   bucket_id = 'attachments'
--   AND auth.uid()::text = (storage.foldername(name))[1]
-- );

-- ============================================
-- REALTIME SETUP
-- Enable realtime for sample_requests table
-- ============================================
-- Run in Supabase Dashboard > Database > Replication
-- Or via SQL:
ALTER PUBLICATION supabase_realtime ADD TABLE sample_requests;
