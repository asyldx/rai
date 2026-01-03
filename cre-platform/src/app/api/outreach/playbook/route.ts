/**
 * Playbook API Routes
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch playbook from database
    const { data, error } = await supabase
      .from('outreach_configs')
      .select('content')
      .eq('key', 'primary_playbook')
      .single();

    if (error) {
      console.error('Error fetching playbook:', error);
      return NextResponse.json({ error: 'Failed to fetch playbook' }, { status: 500 });
    }

    return NextResponse.json({ content: data?.content || '' });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { content } = body;

    if (!content) {
      return NextResponse.json({ error: 'content is required' }, { status: 400 });
    }

    // Update playbook
    const { error } = await supabase
      .from('outreach_configs')
      .upsert(
        {
          key: 'primary_playbook',
          content,
          updated_by: user.id,
        },
        { onConflict: 'key' }
      );

    if (error) {
      console.error('Error updating playbook:', error);
      return NextResponse.json({ error: 'Failed to update playbook' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
