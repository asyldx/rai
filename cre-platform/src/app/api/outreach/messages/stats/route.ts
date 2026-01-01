/**
 * API Route: Get Message Statistics
 *
 * Returns total message count and other statistics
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

    // Get total message count
    const { count: totalMessages } = await supabase
      .from('outreach_messages')
      .select('*', { count: 'exact', head: true });

    // Get inbound message count
    const { count: inboundMessages } = await supabase
      .from('outreach_messages')
      .select('*', { count: 'exact', head: true })
      .eq('direction', 'inbound');

    // Get outbound message count
    const { count: outboundMessages } = await supabase
      .from('outreach_messages')
      .select('*', { count: 'exact', head: true })
      .eq('direction', 'outbound');

    return NextResponse.json({
      total: totalMessages || 0,
      inbound: inboundMessages || 0,
      outbound: outboundMessages || 0,
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
