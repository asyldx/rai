-- =====================================================
-- Module 14: AI Outreach & Multi-Channel Engagement
-- ReachOut Module - Complete Database Schema
-- =====================================================

-- =====================================================
-- LEADS TABLE (Core Entity)
-- =====================================================

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Basic Information
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT,
  title TEXT,
  linkedin_url TEXT,

  -- Lead Status
  status TEXT DEFAULT 'NEW' CHECK (status IN ('NEW', 'QUALIFYING', 'CONVERTED', 'DORMANT', 'OPTED_OUT')),
  source TEXT, -- 'getsales', 'manual', 'referral', etc.

  -- Outreach Configuration
  outreach_mode TEXT DEFAULT 'semi-automatic' CHECK (outreach_mode IN ('fully-automatic', 'semi-automatic')),
  outreach_tier INTEGER DEFAULT 1 CHECK (outreach_tier BETWEEN 1 AND 3),
  current_tier_followup_count INTEGER DEFAULT 0 CHECK (current_tier_followup_count >= 0),
  preferred_channel TEXT DEFAULT 'linkedin' CHECK (preferred_channel IN ('linkedin', 'email', 'whatsapp')),

  -- GetSales Integration
  getsales_contact_id TEXT UNIQUE,
  getsales_automation_id TEXT,
  getsales_tags TEXT[] DEFAULT '{}',
  draft_reply_msg TEXT,

  -- Investment Criteria
  investment_criteria JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  last_message_at TIMESTAMP WITH TIME ZONE,
  last_reply_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for leads
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
CREATE INDEX IF NOT EXISTS idx_leads_getsales_contact_id ON leads(getsales_contact_id);
CREATE INDEX IF NOT EXISTS idx_leads_getsales_automation_id ON leads(getsales_automation_id);
CREATE INDEX IF NOT EXISTS idx_leads_outreach_mode ON leads(outreach_mode);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_outreach_tier ON leads(outreach_tier);
CREATE INDEX IF NOT EXISTS idx_leads_preferred_channel ON leads(preferred_channel);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);

-- =====================================================
-- OUTREACH CONFIGURATION
-- =====================================================

CREATE TABLE IF NOT EXISTS outreach_configs (
  key TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_outreach_configs_updated_at ON outreach_configs(updated_at DESC);

-- =====================================================
-- LEAD ASSET HISTORY
-- =====================================================

CREATE TABLE IF NOT EXISTS lead_asset_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  tier_number INTEGER NOT NULL CHECK (tier_number BETWEEN 1 AND 3),
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  lead_response TEXT,
  response_received_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(lead_id, asset_id, tier_number)
);

CREATE INDEX IF NOT EXISTS idx_lead_asset_history_lead_id ON lead_asset_history(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_asset_history_asset_id ON lead_asset_history(asset_id);
CREATE INDEX IF NOT EXISTS idx_lead_asset_history_sent_at ON lead_asset_history(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_lead_asset_history_tier ON lead_asset_history(tier_number);

-- =====================================================
-- OUTREACH MESSAGES
-- =====================================================

CREATE TABLE IF NOT EXISTS outreach_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL CHECK (message_type IN ('linkedin', 'email', 'whatsapp')),
  direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound')),
  content TEXT NOT NULL,
  getsales_message_id TEXT,
  tier_number INTEGER CHECK (tier_number BETWEEN 1 AND 3),
  followup_number INTEGER CHECK (followup_number BETWEEN 0 AND 4),
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'sent', 'failed', 'delivered', 'read')),
  error_message TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_outreach_messages_lead_id ON outreach_messages(lead_id);
CREATE INDEX IF NOT EXISTS idx_outreach_messages_status ON outreach_messages(status);
CREATE INDEX IF NOT EXISTS idx_outreach_messages_type ON outreach_messages(message_type);
CREATE INDEX IF NOT EXISTS idx_outreach_messages_created_at ON outreach_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outreach_messages_getsales_id ON outreach_messages(getsales_message_id);

-- =====================================================
-- OUTREACH CAMPAIGNS
-- =====================================================

CREATE TABLE IF NOT EXISTS outreach_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  automation_id TEXT UNIQUE,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'archived')),
  channel TEXT NOT NULL CHECK (channel IN ('linkedin', 'email', 'whatsapp')),
  target_criteria JSONB DEFAULT '{}'::jsonb,
  total_leads INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  messages_failed INTEGER DEFAULT 0,
  replies_received INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- Add asset_id column to fix RLS policy issue
  asset_id UUID REFERENCES assets(id)
);

CREATE INDEX IF NOT EXISTS idx_outreach_campaigns_status ON outreach_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_outreach_campaigns_channel ON outreach_campaigns(channel);
CREATE INDEX IF NOT EXISTS idx_outreach_campaigns_created_at ON outreach_campaigns(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outreach_campaigns_automation_id ON outreach_campaigns(automation_id);

-- =====================================================
-- CAMPAIGN LEADS (Junction Table)
-- =====================================================

CREATE TABLE IF NOT EXISTS campaign_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES outreach_campaigns(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'replied', 'converted', 'opted_out', 'failed')),
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(campaign_id, lead_id)
);

CREATE INDEX IF NOT EXISTS idx_campaign_leads_campaign_id ON campaign_leads(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_leads_lead_id ON campaign_leads(lead_id);
CREATE INDEX IF NOT EXISTS idx_campaign_leads_status ON campaign_leads(status);

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for leads
DROP TRIGGER IF EXISTS update_leads_updated_at ON leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for outreach_configs
DROP TRIGGER IF EXISTS update_outreach_configs_updated_at ON outreach_configs;
CREATE TRIGGER update_outreach_configs_updated_at
  BEFORE UPDATE ON outreach_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for outreach_campaigns
DROP TRIGGER IF EXISTS update_outreach_campaigns_updated_at ON outreach_campaigns;
CREATE TRIGGER update_outreach_campaigns_updated_at
  BEFORE UPDATE ON outreach_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Get next asset for lead based on rotation logic
CREATE OR REPLACE FUNCTION get_next_asset_for_lead(
  p_lead_id UUID,
  p_tier_number INTEGER
)
RETURNS TABLE (
  asset_id UUID,
  asset_class TEXT,
  geography TEXT,
  price_range TEXT
) AS $$
DECLARE
  v_investment_criteria JSONB;
  v_used_asset_ids UUID[];
BEGIN
  -- Get lead's investment criteria
  SELECT investment_criteria INTO v_investment_criteria
  FROM leads
  WHERE id = p_lead_id;

  -- Get list of already used assets
  SELECT ARRAY_AGG(lah.asset_id) INTO v_used_asset_ids
  FROM lead_asset_history lah
  WHERE lah.lead_id = p_lead_id;

  -- Return matching assets not yet sent to this lead
  RETURN QUERY
  SELECT
    a.id,
    a.asset_class,
    a.country,
    CASE
      WHEN a.asking_price < 1000000 THEN 'Under €1M'
      WHEN a.asking_price < 5000000 THEN '€1M - €5M'
      WHEN a.asking_price < 10000000 THEN '€5M - €10M'
      ELSE 'Over €10M'
    END as price_range
  FROM assets a
  WHERE
    a.status = 'ACTIVE'
    AND a.disclosure_level >= 0
    AND (v_used_asset_ids IS NULL OR a.id != ALL(v_used_asset_ids))
    -- Apply tier-based filtering
    AND (
      (p_tier_number = 1) OR  -- Tier 1: best match
      (p_tier_number = 2 AND a.country != (
        SELECT country FROM assets WHERE id = (
          SELECT asset_id FROM lead_asset_history
          WHERE lead_id = p_lead_id AND tier_number = 1
          ORDER BY sent_at DESC LIMIT 1
        )
      )) OR  -- Tier 2: different geography
      (p_tier_number = 3 AND a.asset_class != (
        SELECT asset_class FROM assets WHERE id = (
          SELECT asset_id FROM lead_asset_history
          WHERE lead_id = p_lead_id AND tier_number = 2
          ORDER BY sent_at DESC LIMIT 1
        )
      ))  -- Tier 3: different asset class
    )
  ORDER BY
    a.created_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Update campaign stats when messages are sent
CREATE OR REPLACE FUNCTION update_campaign_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE outreach_campaigns c
  SET
    messages_sent = (
      SELECT COUNT(*)
      FROM outreach_messages om
      INNER JOIN campaign_leads cl ON om.lead_id = cl.lead_id
      WHERE cl.campaign_id = c.id AND om.status IN ('sent', 'delivered', 'read')
    ),
    messages_failed = (
      SELECT COUNT(*)
      FROM outreach_messages om
      INNER JOIN campaign_leads cl ON om.lead_id = cl.lead_id
      WHERE cl.campaign_id = c.id AND om.status = 'failed'
    ),
    replies_received = (
      SELECT COUNT(*)
      FROM outreach_messages om
      INNER JOIN campaign_leads cl ON om.lead_id = cl.lead_id
      WHERE cl.campaign_id = c.id AND om.direction = 'inbound'
    )
  WHERE c.id IN (
    SELECT campaign_id FROM campaign_leads WHERE lead_id = NEW.lead_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_campaign_stats_trigger ON outreach_messages;
CREATE TRIGGER update_campaign_stats_trigger
  AFTER INSERT OR UPDATE ON outreach_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_campaign_stats();

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_asset_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_leads ENABLE ROW LEVEL SECURITY;

-- Leads policies
CREATE POLICY "Users can view all leads"
  ON leads FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage leads"
  ON leads FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Outreach configs policies
CREATE POLICY "Admins can manage outreach configs"
  ON outreach_configs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Lead asset history policies
CREATE POLICY "Users can view lead asset history"
  ON lead_asset_history FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage lead asset history"
  ON lead_asset_history FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Outreach messages policies
CREATE POLICY "Users can view outreach messages"
  ON outreach_messages FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage outreach messages"
  ON outreach_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Campaigns policies
CREATE POLICY "Users can view campaigns"
  ON outreach_campaigns FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage campaigns"
  ON outreach_campaigns FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Campaign leads policies
CREATE POLICY "Users can view campaign leads"
  ON campaign_leads FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage campaign leads"
  ON campaign_leads FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- =====================================================
-- INITIAL DATA SEEDING
-- =====================================================

-- Insert default playbook configuration
INSERT INTO outreach_configs (key, content)
VALUES ('primary_playbook', '# Outreach Playbook Guidance

## Tone: Institutional, Professional, Direct.

## Rules:
1. Always suggest an asset teaser (L0) in the initial reach-out.
2. If rejected, ask: "What are your specific investment criteria (Budget, ROI, Location)?"
3. After 4 non-replies, switch Asset/Geography (Tier 2/3).
4. After 3 Tiers, offer to switch to Email.

## Message Templates:

### Initial Outreach (Tier 1)
Hi {{lead_name}},

I came across your profile and thought you might be interested in an off-market opportunity we are currently working on.

{{asset_teaser}}

Would this align with your investment mandate? Happy to share more details.

### Follow-up 1 (Day 3)
{{lead_name}}, wanted to follow up on the opportunity I shared. Have you had a chance to review it?

### Follow-up 2 (Day 7)
Hi {{lead_name}}, checking in one more time. If this particular asset is not a fit, I would be happy to understand your specific criteria better.

### Follow-up 3 (Day 14)
{{lead_name}}, I understand you are likely busy. If the timing is not right, no worries at all.

### Follow-up 4 (Day 21)
Last check-in from my side. Let me know if you would like to stay on my radar for future opportunities.

### Geographic Pivot (Tier 2)
Hi {{lead_name}}, I wanted to reach out with a different opportunity in {{new_geography}}:

{{asset_teaser}}

Does this region align better with your focus?

### Alternative Asset Pivot (Tier 3)
{{lead_name}}, thought I would try one more time with a different type of asset:

{{asset_teaser}}

### Channel Switch Offer
{{lead_name}}, I have shared several opportunities here on LinkedIn. Would you prefer to receive future off-market briefs via email instead?

### Goodbye Message
{{lead_name}}, I appreciate your time. I will mark you as dormant for now, but feel free to reach out if your situation changes. Wishing you success with your investments!

## Tags:
- "NeedAnswer": For any inbound message requiring response.
- "viaEmail": When channel switches to email.
- "investment_criteria_true": When investment mandate is captured.
- "qualified": When lead shows genuine interest and engagement.
- "dormant": After 3-tier rotation exhausted with no response.
- "opted_out": Lead explicitly declines service.

## Intent Detection:
- **Specific Rejection**: Lead says "not interested in UK" → immediately pivot and ask for criteria
- **Service Opt-Out**: Lead says "not interested in your service" → send goodbye and STOP all automation
- **Email Provided**: Extract email, update profile, add "viaEmail" tag, switch channel
- **Interest Shown**: Lead asks questions → add "qualified" tag, move to semi-auto if not already
- **Criteria Shared**: Lead shares budget/geography/asset class → update investment_criteria JSONB field

## Compliance:
- Only share Level 0 (teaser) information
- No specific addresses or sensitive financials
- Respect opt-outs immediately
- Track all communications for audit purposes')
ON CONFLICT (key) DO NOTHING;

-- Add comments
COMMENT ON TABLE leads IS 'Outreach leads from LinkedIn and other channels';
COMMENT ON TABLE outreach_configs IS 'Configuration and playbook storage for AI outreach system';
COMMENT ON TABLE lead_asset_history IS 'Tracks which assets have been shared with each lead for rotation logic';
COMMENT ON TABLE outreach_messages IS 'Audit log of all generated and sent messages for compliance';
COMMENT ON TABLE outreach_campaigns IS 'Bulk outreach campaigns with tracking and analytics';
COMMENT ON TABLE campaign_leads IS 'Junction table linking leads to campaigns';

-- Migration complete
