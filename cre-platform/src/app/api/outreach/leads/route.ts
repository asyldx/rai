/**
 * Lead Management API Routes
 *
 * Handles CRUD operations for outreach leads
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

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const outreachMode = searchParams.get('outreach_mode');
    const preferredChannel = searchParams.get('preferred_channel');
    const automationId = searchParams.get('automation_id');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    // Build query
    let query = supabase
      .from('outreach_leads')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }
    if (outreachMode) {
      query = query.eq('outreach_mode', outreachMode);
    }
    if (preferredChannel) {
      query = query.eq('preferred_channel', preferredChannel);
    }
    if (automationId) {
      query = query.eq('getsales_automation_id', automationId);
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data: leads, error, count } = await query;

    if (error) {
      console.error('Error fetching leads:', error);
      return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
    }

    return NextResponse.json({
      leads,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = await request.json();
    const {
      first_name,
      last_name,
      email,
      company,
      title,
      linkedin_url,
      getsales_contact_id,
      getsales_automation_id,
      outreach_mode = 'semi-automatic',
      preferred_channel = 'linkedin',
      investment_criteria,
      tags,
    } = body;

    // Validate required fields
    if (!first_name || !last_name) {
      return NextResponse.json(
        { error: 'first_name and last_name are required' },
        { status: 400 }
      );
    }

    // Create lead
    const { data: lead, error } = await supabase
      .from('outreach_leads')
      .insert({
        first_name,
        last_name,
        email,
        company,
        title,
        linkedin_url,
        getsales_contact_id,
        getsales_automation_id,
        outreach_mode,
        preferred_channel,
        investment_criteria: investment_criteria || {},
        getsales_tags: tags || [],
        status: 'NEW',
        outreach_tier: 1,
        current_tier_followup_count: 0,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating lead:', error);
      return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
    }

    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
