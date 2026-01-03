/**
 * Email Migration API Route
 *
 * Migrates a lead from LinkedIn to email channel
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getEmailClient, generateOutreachEmailTemplate } from '@/lib/integrations/email';
import { getGetSalesClient } from '@/lib/integrations/getsales';
import { getOutreachMessageGenerator } from '@/lib/ai/outreach-generator';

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
    const { lead_id, asset_id, send_immediately = false } = body;

    if (!lead_id) {
      return NextResponse.json({ error: 'lead_id is required' }, { status: 400 });
    }

    // Fetch lead
    const { data: lead, error: leadError } = await supabase
      .from('outreach_leads')
      .select('*')
      .eq('id', lead_id)
      .single();

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    // Check if email exists
    if (!lead.email) {
      return NextResponse.json({ error: 'Lead does not have an email address' }, { status: 400 });
    }

    // Fetch asset teaser if asset_id provided
    let assetTeaser = '';
    if (asset_id) {
      const { data: asset } = await supabase
        .from('assets')
        .select('*')
        .eq('id', asset_id)
        .single();

      if (asset) {
        const generator = getOutreachMessageGenerator();
        assetTeaser = await generator.generateAssetTeaser(asset);
      }
    }

    // Generate email template
    const platformUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://platform.example.com';
    const unsubscribeUrl = `${platformUrl}/unsubscribe?lead=${lead.id}`;

    const emailTemplate = generateOutreachEmailTemplate({
      leadName: lead.first_name || 'there',
      assetTeaser,
      platformUrl,
      unsubscribeUrl,
    });

    // Update lead to email channel
    await supabase
      .from('outreach_leads')
      .update({
        preferred_channel: 'email',
      })
      .eq('id', lead_id);

    // Add viaEmail tag
    const tags = lead.getsales_tags || [];
    if (!tags.includes('viaEmail')) {
      tags.push('viaEmail');
      await supabase.from('outreach_leads').update({ getsales_tags: tags }).eq('id', lead_id);
    }

    // Stop LinkedIn automation if GetSales contact exists
    if (lead.getsales_contact_id) {
      try {
        const getsalesClient = getGetSalesClient();
        await getsalesClient.stopContactAutomation(lead.getsales_contact_id);
        await getsalesClient.addContactTags(lead.getsales_contact_id, ['viaEmail']);
      } catch (error) {
        console.error('Failed to stop GetSales automation:', error);
        // Continue anyway - email migration is more important
      }
    }

    // Send email if requested
    if (send_immediately) {
      try {
        const emailClient = getEmailClient();
        const result = await emailClient.send({
          to: lead.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
          text: emailTemplate.text,
        });

        // Log the email message
        await supabase.from('outreach_messages').insert({
          lead_id: lead_id,
          message_type: 'email',
          direction: 'outbound',
          content: emailTemplate.text,
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

        return NextResponse.json({
          success: true,
          message: 'Lead migrated to email and initial email sent',
          email_id: result.id,
        });
      } catch (error) {
        console.error('Failed to send email:', error);

        return NextResponse.json({
          success: false,
          message: 'Lead migrated to email but failed to send email',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Return email template for preview/approval
    return NextResponse.json({
      success: true,
      message: 'Lead migrated to email channel',
      email_preview: emailTemplate,
      lead: {
        id: lead.id,
        name: `${lead.first_name} ${lead.last_name}`,
        email: lead.email,
        preferred_channel: 'email',
      },
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
