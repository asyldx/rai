/**
 * Stop Automation for Lead API Route
 *
 * Stops GetSales automation(s) for a specific lead
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const leadId = params.id;
    const body = await request.json();
    const { flow_uuids } = body;

    if (!flow_uuids || !Array.isArray(flow_uuids) || flow_uuids.length === 0) {
      return NextResponse.json(
        { error: 'flow_uuids array is required' },
        { status: 400 }
      );
    }

    // Fetch lead to get getsales_contact_id
    const { data: lead, error: leadError } = await supabase
      .from('outreach_leads')
      .select('id, getsales_contact_id, first_name, last_name')
      .eq('id', leadId)
      .single();

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    if (!lead.getsales_contact_id) {
      return NextResponse.json(
        { error: 'Lead does not have a GetSales contact ID' },
        { status: 400 }
      );
    }

    // Call GetSales API to stop automation(s)
    const apiKey = process.env.GETSALES_API_KEY;
    const baseUrl = process.env.GETSALES_API_URL || 'https://amazing.getsales.io';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'GetSales API key not configured' },
        { status: 500 }
      );
    }

    const response = await fetch(
      `${baseUrl}/flows/api/contacts/${lead.getsales_contact_id}/cancel`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          flow_uuids: flow_uuids,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('GetSales stop automation error:', response.status, errorText);
      return NextResponse.json(
        { error: `Failed to stop automation: ${response.statusText}` },
        { status: response.status }
      );
    }

    const result = await response.json();

    // Clear automation ID from lead
    await supabase
      .from('outreach_leads')
      .update({ getsales_automation_id: null })
      .eq('id', leadId);

    return NextResponse.json({
      success: true,
      message: 'Automation(s) stopped successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error stopping automation:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
