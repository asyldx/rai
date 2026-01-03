-- =====================================================================================
-- Fix Asset Class Check Constraint
-- =====================================================================================
-- Description: Update asset_class constraint to match form values
-- Created: 2025-12-28
-- =====================================================================================

-- Drop old constraint
ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_asset_class_check;

-- Add new constraint with correct values
ALTER TABLE assets ADD CONSTRAINT assets_asset_class_check
  CHECK (asset_class = ANY (ARRAY[
    'office'::text,
    'retail'::text,
    'residential'::text,
    'industrial'::text,
    'hotel'::text,         -- Changed from 'hospitality'
    'mixed_use'::text,     -- Changed from 'mixed'
    'land'::text,
    'other'::text
  ]));
