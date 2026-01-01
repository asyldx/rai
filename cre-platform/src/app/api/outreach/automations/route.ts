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

    // Fetch automations from GetSales
    const apiKey = process.env.GETSALES_API_KEY;
    const baseUrl = process.env.GETSALES_API_URL || 'https://amazing.getsales.io';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'GetSales API key not configured' },
        { status: 500 }
      );
    }

    // Fetch automations from GetSales flows API
    const response = await fetch(`${baseUrl}/flows/api/automations`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('GetSales API error:', response.status, await response.text());
      return NextResponse.json(
        { error: 'Failed to fetch automations from GetSales' },
        { status: response.status }
      );
    }

    const data = await response.json();
    const automations = data.data || data;

    return NextResponse.json({
      automations: Array.isArray(automations) ? automations : [],
      total: Array.isArray(automations) ? automations.length : 0,
    });
  } catch (error) {
    console.error('Error fetching automations:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
