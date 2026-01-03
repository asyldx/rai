-- =====================================================================================
-- Fix Client Members RLS Policy - Remove Recursion
-- =====================================================================================
-- Description: Fix the recursive policy on client_members table
-- Created: 2025-12-28
-- =====================================================================================

-- Drop the existing recursive policy
DROP POLICY IF EXISTS "Users can view own memberships" ON client_members;

-- Create a simpler, non-recursive policy
CREATE POLICY "Users can view own memberships"
ON client_members FOR SELECT
TO authenticated
USING (user_id = auth.uid());
