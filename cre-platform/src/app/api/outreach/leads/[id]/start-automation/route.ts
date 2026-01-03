/**
 * Start Automation for Lead API Route
 *
 * Starts a GetSales automation (flow) for a specific lead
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
    const { flow_uuid } = body;

    if (!flow_uuid) {
      return NextResponse.json(
        { error: 'flow_uuid is required' },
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

    // Call GetSales API to start automation
    const apiKey = process.env.GETSALES_API_KEY;
    const baseUrl = process.env.GETSALES_API_URL || 'https://amazing.getsales.io';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'GetSales API key not configured' },
        { status: 500 }
      );
    }

    const response = await fetch(`${baseUrl}/flows/api/flows/${flow_uuid}/start`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        lead_uuid: lead.getsales_contact_id,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('GetSales start automation error:', response.status, errorText);
      return NextResponse.json(
        { error: `Failed to start automation: ${response.statusText}` },
        { status: response.status }
      );
    }

    const result = await response.json();

    // Update lead with automation ID
    await supabase
      .from('outreach_leads')
      .update({ getsales_automation_id: flow_uuid })
      .eq('id', leadId);

    return NextResponse.json({
      success: true,
      message: 'Automation started successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error starting automation:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
