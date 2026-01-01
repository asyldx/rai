/**
 * API Route to get and update individual playbook
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPlaybook, EXTRACTION_PLAYBOOKS } from '@/lib/ai/extraction-playbooks';
import fs from 'fs/promises';
import path from 'path';

export async function GET(
  request: NextRequest,
  { params }: { params: { playbookKey: string } }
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

    const playbookKey = params.playbookKey;
    const playbook = getPlaybook(playbookKey);

    if (!playbook) {
      return NextResponse.json({ error: 'Playbook not found' }, { status: 404 });
    }

    return NextResponse.json({
      playbook: {
        key: playbook.assetClass,
        name: playbook.name,
        description: playbook.description,
        prompt: playbook.prompt,
        fields: playbook.fields,
      },
    });
  } catch (error) {
    console.error('Error fetching playbook:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { playbookKey: string } }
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

    const playbookKey = params.playbookKey;
    const body = await request.json();
    const { prompt, fields } = body;

    // Validate inputs
    if (!prompt || !fields) {
      return NextResponse.json(
        { error: 'Prompt and fields are required' },
        { status: 400 }
      );
    }

    // Store in database for runtime use
    const { error: upsertError } = await supabase
      .from('extraction_playbooks')
      .upsert({
        playbook_key: playbookKey,
        prompt,
        fields,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'playbook_key'
      });

    if (upsertError) {
      console.error('Database upsert error:', upsertError);
      return NextResponse.json(
        { error: 'Failed to save playbook' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Playbook updated successfully',
    });
  } catch (error) {
    console.error('Error updating playbook:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
