-- Clients Table (Legal Entities)
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name TEXT NOT NULL,
  trading_name TEXT,
  registration_number TEXT,
  jurisdiction TEXT,
  entity_type TEXT CHECK (entity_type IN
    ('fund', 'family_office', 'reit', 'developer', 'broker',
     'corporate', 'individual', 'other')),
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  country TEXT,
  postal_code TEXT,
  -- KYC Status
  kyc_status TEXT DEFAULT 'not_started' CHECK (kyc_status IN
    ('not_started', 'submitted', 'under_review', 'approved',
     'rejected', 'refresh_required')),
  kyc_approved_at TIMESTAMPTZ,
  kyc_expires_at TIMESTAMPTZ,
  -- Compliance
  aml_risk_rating TEXT CHECK (aml_risk_rating IN
    ('low', 'medium', 'high', 'unrated')),
  is_intermediary BOOLEAN DEFAULT false,
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client Members (User-Client Relationship)
CREATE TABLE client_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN
    ('decision_maker', 'negotiator', 'analyst',
     'legal', 'compliance', 'viewer', 'admin')),
  is_signatory BOOLEAN DEFAULT false,
  signatory_verified_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  invited_by UUID REFERENCES auth.users(id),
  UNIQUE(client_id, user_id)
);

-- Access Requests (Closed Onboarding)
CREATE TABLE access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  company_type TEXT CHECK (company_type IN
    ('fund', 'family_office', 'reit', 'developer', 'broker', 'other')),
  role_requested TEXT CHECK (role_requested IN
    ('buyer', 'seller', 'intermediary')),
  phone TEXT,
  linkedin_url TEXT,
  referral_source TEXT,
  notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN
    ('pending', 'under_review', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES auth.users(id),
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- Invite Links
CREATE TABLE invite_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_by UUID REFERENCES auth.users(id),
  client_id UUID REFERENCES clients(id),
  role_preset TEXT,
  max_uses INTEGER DEFAULT 1,
  uses_count INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Whitelisted Domains
CREATE TABLE whitelisted_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL UNIQUE,
  auto_approve BOOLEAN DEFAULT false,
  default_client_id UUID REFERENCES clients(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Permissions Table
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  conditions JSONB DEFAULT '{}'::jsonb,
  UNIQUE(role, resource, action)
);

-- Seed initial permissions
INSERT INTO permissions (role, resource, action) VALUES
  -- Decision Maker permissions
  ('decision_maker', 'client_users', 'manage'),
  ('decision_maker', 'deals', 'approve'),
  ('decision_maker', 'documents', 'sign'),
  ('decision_maker', 'assets', 'view'),
  ('decision_maker', 'assets', 'create'),
  ('decision_maker', 'data_room', 'access'),

  -- Negotiator permissions
  ('negotiator', 'deals', 'submit_loi'),
  ('negotiator', 'data_room', 'access'),
  ('negotiator', 'assets', 'view'),

  -- Analyst permissions
  ('analyst', 'assets', 'view'),
  ('analyst', 'data_room', 'view'),
  ('analyst', 'reports', 'generate'),

  -- Legal permissions
  ('legal', 'documents', 'review'),
  ('legal', 'data_room', 'access'),

  -- Compliance permissions
  ('compliance', 'kyc', 'review'),
  ('compliance', 'aml', 'screen'),
  ('compliance', 'reports', 'generate'),

  -- Viewer permissions
  ('viewer', 'assets', 'view_approved'),

  -- Admin permissions
  ('admin', 'assets', 'view_all'),
  ('admin', 'users', 'manage'),
  ('admin', 'clients', 'manage'),
  ('admin', 'audit_log', 'read'),
  ('admin', 'system', 'configure');

-- Permission Check Function
CREATE OR REPLACE FUNCTION check_permission(
  p_user_id UUID,
  p_resource TEXT,
  p_action TEXT,
  p_client_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_role TEXT;
  v_has_permission BOOLEAN;
BEGIN
  -- Get user's role for the client
  SELECT role INTO v_role
  FROM client_members
  WHERE user_id = p_user_id
    AND (p_client_id IS NULL OR client_id = p_client_id)
  LIMIT 1;

  -- If no role found, return false
  IF v_role IS NULL THEN
    RETURN false;
  END IF;

  -- Check if role has permission
  SELECT EXISTS (
    SELECT 1 FROM permissions
    WHERE role = v_role
      AND resource = p_resource
      AND action = p_action
  ) INTO v_has_permission;

  RETURN v_has_permission;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Indexes
CREATE INDEX idx_client_members_user ON client_members(user_id);
CREATE INDEX idx_client_members_client ON client_members(client_id);
CREATE INDEX idx_access_requests_status ON access_requests(status);
CREATE INDEX idx_access_requests_email ON access_requests(email);

-- Enable RLS
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE invite_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE whitelisted_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for clients
CREATE POLICY "Users can view own client"
  ON clients FOR SELECT
  USING (
    id IN (SELECT client_id FROM client_members WHERE user_id = auth.uid())
    OR check_permission(auth.uid(), 'clients', 'view_all')
  );

CREATE POLICY "Admins can manage clients"
  ON clients FOR ALL
  USING (check_permission(auth.uid(), 'clients', 'manage'));

-- RLS Policies for client_members
CREATE POLICY "Users can view own memberships"
  ON client_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR client_id IN (SELECT client_id FROM client_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Decision makers can manage client members"
  ON client_members FOR ALL
  USING (check_permission(auth.uid(), 'client_users', 'manage', client_id));

-- RLS Policies for access_requests
CREATE POLICY "Users can view own access request"
  ON access_requests FOR SELECT
  USING (email = auth.jwt()->>'email');

CREATE POLICY "Admins can manage access requests"
  ON access_requests FOR ALL
  USING (check_permission(auth.uid(), 'users', 'manage'));

-- Trigger to update clients.updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
