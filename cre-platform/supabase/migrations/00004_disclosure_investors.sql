-- Disclosure Access Control
CREATE TABLE disclosure_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  granted_level TEXT NOT NULL CHECK (granted_level IN ('L1', 'L2', 'VDR')),
  granted_by UUID REFERENCES auth.users(id),
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  -- Conditions met
  nda_signed BOOLEAN DEFAULT false,
  kyc_approved BOOLEAN DEFAULT false,
  UNIQUE(asset_id, client_id)
);

-- Investor Profiles
CREATE TABLE investor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE UNIQUE,
  -- Ticket Size
  min_ticket_eur NUMERIC,
  max_ticket_eur NUMERIC,
  -- Geography
  target_countries TEXT[] DEFAULT '{}',
  target_cities TEXT[] DEFAULT '{}',
  excluded_regions TEXT[] DEFAULT '{}',
  -- Asset Types
  target_asset_classes TEXT[] DEFAULT '{}',
  excluded_asset_classes TEXT[] DEFAULT '{}',
  -- Returns
  min_yield NUMERIC,
  max_yield NUMERIC,
  target_irr_min NUMERIC,
  target_irr_max NUMERIC,
  -- Risk & Strategy
  risk_band TEXT CHECK (risk_band IN ('core', 'core_plus', 'value_add', 'opportunistic')),
  leverage_preference TEXT CHECK (leverage_preference IN ('none', 'low', 'moderate', 'high')),
  hold_period_years INTEGER,
  -- ESG
  esg_required BOOLEAN DEFAULT false,
  esg_constraints JSONB DEFAULT '{}'::jsonb,
  -- Preferences
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Saved Searches & Alerts
CREATE TABLE saved_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  filters JSONB NOT NULL,
  alert_enabled BOOLEAN DEFAULT true,
  alert_frequency TEXT DEFAULT 'daily' CHECK (alert_frequency IN
    ('immediate', 'daily', 'weekly')),
  last_alerted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Asset-Investor Matches
CREATE TABLE asset_investor_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  -- Scoring
  match_score INTEGER CHECK (match_score >= 0 AND match_score <= 100),
  match_reasons JSONB DEFAULT '[]'::jsonb,
  mismatch_reasons JSONB DEFAULT '[]'::jsonb,
  -- Status
  notified BOOLEAN DEFAULT false,
  notified_at TIMESTAMPTZ,
  -- Timestamps
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(asset_id, client_id)
);

-- Outreach Campaigns
CREATE TABLE outreach_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES assets(id),
  created_by UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  channel TEXT CHECK (channel IN ('email', 'whatsapp', 'linkedin')),
  status TEXT DEFAULT 'draft' CHECK (status IN
    ('draft', 'scheduled', 'sent', 'completed')),
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Outreach Links (Tracked links for non-registered users)
CREATE TABLE outreach_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES outreach_campaigns(id),
  asset_id UUID REFERENCES assets(id),
  token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_uuid()::text::bytea, 'hex'),
  recipient_email TEXT,
  recipient_name TEXT,
  recipient_company TEXT,
  -- Tracking
  email_sent_at TIMESTAMPTZ,
  email_opened_at TIMESTAMPTZ,
  link_clicked_at TIMESTAMPTZ,
  page_views INTEGER DEFAULT 0,
  time_on_page_seconds INTEGER DEFAULT 0,
  -- Conversion
  interest_expressed_at TIMESTAMPTZ,
  access_requested_at TIMESTAMPTZ,
  -- Expiry
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Interest Expressions
CREATE TABLE interest_expressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES assets(id),
  -- Source (registered or outreach)
  client_id UUID REFERENCES clients(id),
  outreach_link_id UUID REFERENCES outreach_links(id),
  -- Contact info (for non-registered)
  contact_email TEXT,
  contact_name TEXT,
  contact_company TEXT,
  contact_phone TEXT,
  -- Interest details
  interest_level TEXT CHECK (interest_level IN
    ('browsing', 'interested', 'serious', 'ready_to_bid')),
  notes TEXT,
  -- Follow-up
  follow_up_task_id UUID,
  followed_up_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_disclosure_access_asset ON disclosure_access(asset_id);
CREATE INDEX idx_disclosure_access_client ON disclosure_access(client_id);
CREATE INDEX idx_investor_profiles_client ON investor_profiles(client_id);
CREATE INDEX idx_asset_investor_matches_asset ON asset_investor_matches(asset_id);
CREATE INDEX idx_asset_investor_matches_client ON asset_investor_matches(client_id);
CREATE INDEX idx_asset_investor_matches_score ON asset_investor_matches(match_score DESC);
CREATE INDEX idx_interest_expressions_asset ON interest_expressions(asset_id);

-- Enable RLS
ALTER TABLE disclosure_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE investor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_investor_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE interest_expressions ENABLE ROW LEVEL SECURITY;

-- Get Disclosure Level Function
CREATE OR REPLACE FUNCTION get_asset_disclosure_level(
  p_asset_id UUID,
  p_user_id UUID
) RETURNS TEXT AS $$
DECLARE
  v_client_id UUID;
  v_granted_level TEXT;
  v_kyc_status TEXT;
BEGIN
  -- Get user's client
  SELECT client_id INTO v_client_id
  FROM client_members WHERE user_id = p_user_id LIMIT 1;

  -- If no client, return L0
  IF v_client_id IS NULL THEN
    RETURN 'L0';
  END IF;

  -- Check disclosure access
  SELECT granted_level INTO v_granted_level
  FROM disclosure_access
  WHERE asset_id = p_asset_id
    AND client_id = v_client_id
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW());

  -- If L2 or VDR, verify KYC is still valid
  IF v_granted_level IN ('L2', 'VDR') THEN
    SELECT kyc_status INTO v_kyc_status
    FROM clients WHERE id = v_client_id;

    IF v_kyc_status != 'approved' THEN
      RETURN 'L1';  -- Downgrade if KYC expired
    END IF;
  END IF;

  RETURN COALESCE(v_granted_level, 'L0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Calculate Match Score Function
CREATE OR REPLACE FUNCTION calculate_match_score(
  p_asset_id UUID,
  p_client_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_asset assets%ROWTYPE;
  v_profile investor_profiles%ROWTYPE;
  v_score INTEGER := 0;
  v_reasons JSONB := '[]'::jsonb;
BEGIN
  SELECT * INTO v_asset FROM assets WHERE id = p_asset_id;
  SELECT * INTO v_profile FROM investor_profiles WHERE client_id = p_client_id;

  -- If no profile exists, return 0
  IF v_profile IS NULL THEN
    RETURN 0;
  END IF;

  -- Check ticket size (25 points max)
  IF v_asset.asking_price BETWEEN COALESCE(v_profile.min_ticket_eur, 0)
     AND COALESCE(v_profile.max_ticket_eur, 999999999) THEN
    v_score := v_score + 25;
    v_reasons := v_reasons || '"Price within target range"';
  END IF;

  -- Check geography (25 points max)
  IF v_asset.country = ANY(v_profile.target_countries) THEN
    v_score := v_score + 15;
    v_reasons := v_reasons || '"Target country match"';
  END IF;
  IF v_asset.city = ANY(v_profile.target_cities) THEN
    v_score := v_score + 10;
    v_reasons := v_reasons || '"Target city match"';
  END IF;

  -- Check asset class (25 points max)
  IF v_asset.asset_class = ANY(v_profile.target_asset_classes) THEN
    v_score := v_score + 25;
    v_reasons := v_reasons || '"Target asset class"';
  END IF;

  -- Check yield (25 points max)
  IF v_asset.net_yield BETWEEN COALESCE(v_profile.min_yield, 0)
     AND COALESCE(v_profile.max_yield, 100) THEN
    v_score := v_score + 25;
    v_reasons := v_reasons || '"Yield within target range"';
  END IF;

  -- Store result
  INSERT INTO asset_investor_matches
    (asset_id, client_id, match_score, match_reasons)
  VALUES (p_asset_id, p_client_id, v_score, v_reasons)
  ON CONFLICT (asset_id, client_id)
  DO UPDATE SET match_score = v_score, match_reasons = v_reasons,
                calculated_at = NOW();

  RETURN v_score;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update investor_profiles.updated_at
CREATE TRIGGER update_investor_profiles_updated_at
  BEFORE UPDATE ON investor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
