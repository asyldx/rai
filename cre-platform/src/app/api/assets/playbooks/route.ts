/**
 * API Route to get all available extraction playbooks
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAllPlaybooks } from '@/lib/ai/extraction-playbooks';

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

    // Get all available playbooks
    const playbooks = getAllPlaybooks();

    // Format for UI consumption
    const formattedPlaybooks = playbooks.map((playbook) => ({
      key: playbook.assetClass,
      name: playbook.name,
      description: playbook.description,
    }));

    return NextResponse.json({
      playbooks: formattedPlaybooks,
    });
  } catch (error) {
    console.error('Error fetching playbooks:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
