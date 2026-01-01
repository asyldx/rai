-- KYC Applications
CREATE TABLE kyc_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) NOT NULL,
  submitted_by UUID REFERENCES auth.users(id),
  application_type TEXT CHECK (application_type IN
    ('buyer', 'seller', 'intermediary')),
  -- Status workflow
  status TEXT DEFAULT 'draft' CHECK (status IN
    ('draft', 'submitted', 'under_review', 'info_requested',
     'approved', 'rejected', 'refresh_required')),
  -- Review
  reviewed_by UUID REFERENCES auth.users(id),
  review_notes TEXT,
  rejection_reason TEXT,
  -- Timestamps
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- KYC Documents
CREATE TABLE kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES kyc_applications(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN
    ('corporate_registration', 'articles_of_association', 'ubo_declaration',
     'director_id', 'ubo_id', 'proof_of_address', 'signatory_authority',
     'bank_reference', 'source_of_funds', 'other')),
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  -- Verification
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN
    ('pending', 'verified', 'rejected', 'expired')),
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  expiry_date DATE,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- UBO (Ultimate Beneficial Owner) Records
CREATE TABLE ubo_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  nationality TEXT,
  ownership_percentage NUMERIC CHECK (ownership_percentage >= 0 AND ownership_percentage <= 100),
  is_pep BOOLEAN DEFAULT false,
  pep_details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AML Screenings
CREATE TABLE aml_screenings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id),
  ubo_id UUID REFERENCES ubo_records(id),
  screening_provider TEXT,
  screening_result JSONB,
  risk_score INTEGER,
  sanctions_match BOOLEAN DEFAULT false,
  pep_match BOOLEAN DEFAULT false,
  adverse_media_match BOOLEAN DEFAULT false,
  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN
    ('pending', 'clear', 'flagged', 'rejected')),
  reviewed_by UUID REFERENCES auth.users(id),
  review_notes TEXT,
  screened_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agreement Templates
CREATE TABLE agreement_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_type TEXT NOT NULL CHECK (template_type IN ('nda', 'loi', 'psa', 'other')),
  name TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  content TEXT NOT NULL,
  variables JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client Agreements (Signed agreements)
CREATE TABLE client_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES agreement_templates(id),
  client_id UUID REFERENCES clients(id),
  asset_id UUID REFERENCES assets(id),
  agreement_type TEXT NOT NULL CHECK (agreement_type IN ('nda', 'loi', 'psa', 'other')),
  -- Document
  content TEXT,
  storage_path TEXT,
  -- Signature
  status TEXT DEFAULT 'draft' CHECK (status IN
    ('draft', 'sent_for_signature', 'partially_signed', 'fully_signed', 'declined', 'expired')),
  docusign_envelope_id TEXT,
  signed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agreement Signatories
CREATE TABLE agreement_signatories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID REFERENCES client_agreements(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  signing_order INTEGER DEFAULT 1,
  status TEXT DEFAULT 'pending' CHECK (status IN
    ('pending', 'sent', 'signed', 'declined')),
  signed_at TIMESTAMPTZ,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deals (Deal Pipeline)
CREATE TABLE deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES assets(id) NOT NULL,
  buyer_client_id UUID REFERENCES clients(id) NOT NULL,
  seller_client_id UUID REFERENCES clients(id) NOT NULL,
  -- Deal Details
  offer_amount NUMERIC,
  status TEXT DEFAULT 'interest_expressed' CHECK (status IN
    ('interest_expressed', 'nda_signed', 'loi_submitted', 'loi_accepted',
     'due_diligence', 'final_offer', 'under_contract', 'closed', 'withdrawn')),
  -- Financials
  earnest_money_deposit NUMERIC,
  financing_terms TEXT,
  contingencies JSONB DEFAULT '[]'::jsonb,
  -- Timeline
  proposed_close_date DATE,
  actual_close_date DATE,
  -- Participants
  buyer_broker_id UUID REFERENCES clients(id),
  seller_broker_id UUID REFERENCES clients(id),
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deal Stage History
CREATE TABLE deal_stage_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT,
  changed_by UUID REFERENCES auth.users(id),
  notes TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deal Notes
CREATE TABLE deal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id),
  content TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT true,
  mentioned_users UUID[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Rooms (Virtual Data Room)
CREATE TABLE data_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID REFERENCES assets(id) NOT NULL UNIQUE,
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Room Folders
CREATE TABLE data_room_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_room_id UUID REFERENCES data_rooms(id) ON DELETE CASCADE,
  parent_folder_id UUID REFERENCES data_room_folders(id),
  name TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Room Documents
CREATE TABLE data_room_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id UUID REFERENCES data_room_folders(id) ON DELETE CASCADE,
  asset_document_id UUID REFERENCES asset_documents(id),
  name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_size_bytes BIGINT,
  version INTEGER DEFAULT 1,
  uploaded_by UUID REFERENCES auth.users(id),
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Room Access
CREATE TABLE data_room_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_room_id UUID REFERENCES data_rooms(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id),
  user_id UUID REFERENCES auth.users(id),
  access_level TEXT DEFAULT 'view' CHECK (access_level IN ('view', 'download', 'upload')),
  granted_by UUID REFERENCES auth.users(id),
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);

-- Data Room Q&A
CREATE TABLE data_room_qa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_room_id UUID REFERENCES data_rooms(id) ON DELETE CASCADE,
  document_id UUID REFERENCES data_room_documents(id),
  asked_by_client_id UUID REFERENCES clients(id),
  asked_by_user_id UUID REFERENCES auth.users(id),
  question TEXT NOT NULL,
  answer TEXT,
  answered_by UUID REFERENCES auth.users(id),
  is_private BOOLEAN DEFAULT false,
  asked_at TIMESTAMPTZ DEFAULT NOW(),
  answered_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_kyc_applications_client ON kyc_applications(client_id);
CREATE INDEX idx_kyc_applications_status ON kyc_applications(status);
CREATE INDEX idx_kyc_documents_application ON kyc_documents(application_id);
CREATE INDEX idx_ubo_records_client ON ubo_records(client_id);
CREATE INDEX idx_aml_screenings_client ON aml_screenings(client_id);
CREATE INDEX idx_client_agreements_client ON client_agreements(client_id);
CREATE INDEX idx_client_agreements_asset ON client_agreements(asset_id);
CREATE INDEX idx_deals_asset ON deals(asset_id);
CREATE INDEX idx_deals_buyer ON deals(buyer_client_id);
CREATE INDEX idx_deals_seller ON deals(seller_client_id);
CREATE INDEX idx_deals_status ON deals(status);
CREATE INDEX idx_data_rooms_asset ON data_rooms(asset_id);
CREATE INDEX idx_data_room_folders_parent ON data_room_folders(parent_folder_id);

-- Enable RLS
ALTER TABLE kyc_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ubo_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE aml_screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreement_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreement_signatories ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_stage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_room_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_room_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_room_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_room_qa ENABLE ROW LEVEL SECURITY;

-- RLS Policies for kyc_applications
CREATE POLICY "Users can view own client's KYC"
  ON kyc_applications FOR SELECT
  USING (
    client_id IN (SELECT client_id FROM client_members WHERE user_id = auth.uid())
    OR check_permission(auth.uid(), 'kyc', 'review')
  );

-- RLS Policies for deals
CREATE POLICY "Deal participants can view deals"
  ON deals FOR SELECT
  USING (
    buyer_client_id IN (SELECT client_id FROM client_members WHERE user_id = auth.uid())
    OR seller_client_id IN (SELECT client_id FROM client_members WHERE user_id = auth.uid())
    OR check_permission(auth.uid(), 'deals', 'view_all')
  );

-- Triggers
CREATE TRIGGER update_deals_updated_at
  BEFORE UPDATE ON deals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to track deal stage changes
CREATE OR REPLACE FUNCTION track_deal_stage_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO deal_stage_history (deal_id, from_status, to_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_deal_status_change
  AFTER UPDATE ON deals
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION track_deal_stage_change();

-- Seed default agreement templates
INSERT INTO agreement_templates (template_type, name, content, variables) VALUES
  ('nda', 'Standard NDA', 'MUTUAL NON-DISCLOSURE AGREEMENT...', '["client_name", "asset_address", "date"]'::jsonb),
  ('loi', 'Letter of Intent', 'LETTER OF INTENT...', '["buyer_name", "seller_name", "asset_address", "offer_amount", "closing_date"]'::jsonb);
