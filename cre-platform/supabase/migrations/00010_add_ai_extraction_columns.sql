-- =====================================================================================
-- Add AI Extraction Columns to Assets Table
-- =====================================================================================
-- Description: Add columns needed for AI-extracted asset data
-- Created: 2025-12-28
-- =====================================================================================

-- Add address column (alias for address_line1)
ALTER TABLE assets ADD COLUMN IF NOT EXISTS address text;

-- Add missing columns from AI extraction
ALTER TABLE assets ADD COLUMN IF NOT EXISTS gross_yield numeric;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS gross_area_sqm numeric;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS net_lettable_area_sqm numeric;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS year_renovated integer;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS number_of_units integer;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS capex_requirements numeric;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS target_closing_date date;

-- Update address from address_line1 if it exists
UPDATE assets SET address = address_line1 WHERE address IS NULL AND address_line1 IS NOT NULL;
