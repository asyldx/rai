/**
 * API Route: Get GetSales Automations
 *
 * Fetches all automations from GetSales account
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch automations (flows) from GetSales
    const apiKey = process.env.GETSALES_API_KEY;
    const baseUrl = process.env.GETSALES_API_URL || 'https://amazing.getsales.io';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'GetSales API key not configured' },
        { status: 500 }
      );
    }

    // Fetch flows from GetSales using the correct endpoint
    try {
      const response = await fetch(`${baseUrl}/flows/api/flows`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        console.log('GetSales flows endpoint returned error:', response.status);
        // Return empty list if endpoint doesn't exist or returns error
        return NextResponse.json({
          automations: [],
          total: 0,
        });
      }

      const data = await response.json();
      const flows = data.data || data;

      // Map flows to automation format expected by frontend
      const automations = Array.isArray(flows) ? flows.map((flow: any) => ({
        id: flow.uuid || flow.id,
        uuid: flow.uuid || flow.id,
        name: flow.name || flow.title || `Flow ${flow.id}`,
        status: flow.status || 'active',
        created_at: flow.created_at,
        updated_at: flow.updated_at,
      })) : [];

      return NextResponse.json({
        automations,
        total: automations.length,
      });
    } catch (fetchError) {
      console.log('Error fetching flows from GetSales:', fetchError);
      // Return empty list on error
      return NextResponse.json({
        automations: [],
        total: 0,
      });
    }
  } catch (error) {
    console.error('Error fetching automations:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
