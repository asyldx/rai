import { createClient } from '../supabase/server'

export interface MatchCriteria {
  ticketSize?: { min: number; max: number }
  countries?: string[]
  cities?: string[]
  assetClasses?: string[]
  yieldRange?: { min: number; max: number }
  irrRange?: { min: number; max: number }
}

export interface MatchResult {
  assetId: string
  clientId: string
  score: number
  reasons: string[]
  mismatches: string[]
}

export async function calculateMatchScore(
  assetId: string,
  clientId: string
): Promise<number> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('calculate_match_score', {
    p_asset_id: assetId,
    p_client_id: clientId,
  })

  if (error) {
    console.error('Failed to calculate match score:', error)
    return 0
  }

  return data as number
}

export async function findMatchingInvestors(assetId: string, threshold: number = 50) {
  const supabase = await createClient()

  const { data: asset, error: assetError } = await supabase
    .from('assets')
    .select('*')
    .eq('id', assetId)
    .single()

  if (assetError || !asset) {
    console.error('Failed to fetch asset:', assetError)
    return []
  }

  const { data: investors, error: investorsError } = await supabase
    .from('investor_profiles')
    .select('*, client:clients(*)')

  if (investorsError) {
    console.error('Failed to fetch investors:', investorsError)
    return []
  }

  const matches: MatchResult[] = []

  for (const investor of investors) {
    const score = await calculateMatchScore(assetId, investor.client_id)

    if (score >= threshold) {
      const { data: matchData } = await supabase
        .from('asset_investor_matches')
        .select('*')
        .eq('asset_id', assetId)
        .eq('client_id', investor.client_id)
        .single()

      matches.push({
        assetId,
        clientId: investor.client_id,
        score,
        reasons: matchData?.match_reasons || [],
        mismatches: matchData?.mismatch_reasons || [],
      })
    }
  }

  return matches.sort((a, b) => b.score - a.score)
}

export async function findMatchingAssets(clientId: string, threshold: number = 50) {
  const supabase = await createClient()

  const { data: investor, error: investorError } = await supabase
    .from('investor_profiles')
    .select('*')
    .eq('client_id', clientId)
    .single()

  if (investorError || !investor) {
    console.error('Failed to fetch investor profile:', investorError)
    return []
  }

  const { data: assets, error: assetsError } = await supabase
    .from('assets')
    .select('*')
    .eq('status', 'active')

  if (assetsError) {
    console.error('Failed to fetch assets:', assetsError)
    return []
  }

  const matches: MatchResult[] = []

  for (const asset of assets) {
    const score = await calculateMatchScore(asset.id, clientId)

    if (score >= threshold) {
      const { data: matchData } = await supabase
        .from('asset_investor_matches')
        .select('*')
        .eq('asset_id', asset.id)
        .eq('client_id', clientId)
        .single()

      matches.push({
        assetId: asset.id,
        clientId,
        score,
        reasons: matchData?.match_reasons || [],
        mismatches: matchData?.mismatch_reasons || [],
      })
    }
  }

  return matches.sort((a, b) => b.score - a.score)
}

export async function recalculateAllMatches() {
  const supabase = await createClient()

  const { data: assets } = await supabase
    .from('assets')
    .select('id')
    .eq('status', 'active')

  const { data: investors } = await supabase
    .from('investor_profiles')
    .select('client_id')

  if (!assets || !investors) {
    console.error('Failed to fetch data for match recalculation')
    return
  }

  for (const asset of assets) {
    for (const investor of investors) {
      await calculateMatchScore(asset.id, investor.client_id)
    }
  }
}
