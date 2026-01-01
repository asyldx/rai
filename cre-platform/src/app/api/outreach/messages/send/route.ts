/**
 * Send Message API Route
 *
 * Sends or approves outreach messages
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGetSalesClient } from '@/lib/integrations/getsales';
import { getUnipileClient } from '@/lib/integrations/unipile';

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
    const { message_id, lead_id, content, automation_mode, channel } = body;

    console.log('[Send Message] Request:', {
      message_id,
      lead_id,
      automation_mode: automation_mode || 'manual',
      channel: channel || 'linkedin',
      content: content?.substring(0, 50)
    });

    // Either message_id or (lead_id + content) is required
    if (!message_id && (!lead_id || !content)) {
      return NextResponse.json(
        { error: 'Either message_id or (lead_id + content) is required' },
        { status: 400 }
      );
    }

    let messageToSend;
    let leadData;

    if (message_id) {
      // Fetch existing message
      const { data, error } = await supabase
        .from('outreach_messages')
        .select(
          `
          *,
          lead:leads(*)
        `
        )
        .eq('id', message_id)
        .single();

      if (error || !data) {
        return NextResponse.json({ error: 'Message not found' }, { status: 404 });
      }

      messageToSend = data;
      leadData = data.lead;
    } else {
      // Fetch lead and use provided content
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('id', lead_id)
        .single();

      if (error || !data) {
        console.error('[Send Message] Lead not found:', { lead_id, error });
        return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
      }

      console.log('[Send Message] Lead found:', { id: data.id, getsales_contact_id: data.getsales_contact_id });

      leadData = data;

      // Validate followup count doesn't exceed maximum (4 followups per tier)
      if (leadData.current_tier_followup_count >= 4) {
        return NextResponse.json(
          {
            error: `Maximum followups (4) reached for tier ${leadData.outreach_tier}. Please move lead to next tier.`
          },
          { status: 400 }
        );
      }

      // Create a new message record
      const { data: newMessage, error: createError } = await supabase
        .from('outreach_messages')
        .insert({
          lead_id: lead_id,
          message_type: channel || leadData.preferred_channel || 'linkedin',
          direction: 'outbound',
          content: content,
          tier_number: leadData.outreach_tier,
          followup_number: leadData.current_tier_followup_count,
          status: 'pending',
          created_by: user.id,
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating message:', createError);
        return NextResponse.json({ error: 'Failed to create message' }, { status: 500 });
      }

      messageToSend = newMessage;
    }

    // Route message based on channel type
    if (messageToSend.message_type === 'email' || messageToSend.message_type === 'telegram' || messageToSend.message_type === 'whatsapp') {
      // Send via Unipile for email, telegram, and whatsapp
      try {
        const unipileClient = getUnipileClient();

        // Get Unipile account ID from environment or lead data
        // For now, we'll need to configure this
        const unipileAccountId = process.env.UNIPILE_ACCOUNT_ID;
        if (!unipileAccountId) {
          throw new Error('UNIPILE_ACCOUNT_ID is not configured. Please set up your Unipile account ID in environment variables.');
        }

        console.log('[Send Message] Sending via Unipile API...', {
          channel: messageToSend.message_type,
          account_id: unipileAccountId
        });

        let sentMessage;

        if (messageToSend.message_type === 'email') {
          // Send email via Unipile
          if (!leadData.email) {
            throw new Error('Lead does not have an email address');
          }

          sentMessage = await unipileClient.sendEmail({
            account_id: unipileAccountId,
            to: [leadData.email],
            subject: `Message from ${leadData.company || 'CRE Platform'}`,
            body: messageToSend.content,
          });
        } else if (messageToSend.message_type === 'telegram') {
          // Send Telegram message via Unipile
          // Need to determine recipient identifier (username or phone)
          const telegramUsername = leadData.telegram_username || leadData.linkedin_url?.split('/').pop();
          if (!telegramUsername) {
            throw new Error('Lead does not have a Telegram username. Please add it to the lead profile.');
          }

          sentMessage = await unipileClient.sendTelegramMessage({
            account_id: unipileAccountId,
            recipient: telegramUsername,
            text: messageToSend.content,
          });
        } else if (messageToSend.message_type === 'whatsapp') {
          // Send WhatsApp message via Unipile
          // Need phone number in international format
          const phoneNumber = leadData.phone_number || leadData.whatsapp_number;
          if (!phoneNumber) {
            throw new Error('Lead does not have a phone number for WhatsApp. Please add it to the lead profile.');
          }

          sentMessage = await unipileClient.sendWhatsAppMessage({
            account_id: unipileAccountId,
            recipient: phoneNumber,
            text: messageToSend.content,
          });
        }

        console.log('[Send Message] Message sent successfully via Unipile', {
          message_id: sentMessage?.id,
          status: sentMessage?.status
        });

        // Update message status
        await supabase
          .from('outreach_messages')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            unipile_message_id: sentMessage?.id,
          })
          .eq('id', messageToSend.id);

        // Update lead timestamps
        await supabase
          .from('leads')
          .update({
            last_message_at: new Date().toISOString(),
            draft_reply_msg: null, // Clear draft after sending
            current_tier_followup_count: leadData.current_tier_followup_count + 1,
          })
          .eq('id', leadData.id);

        return NextResponse.json({
          success: true,
          message: `${messageToSend.message_type.charAt(0).toUpperCase() + messageToSend.message_type.slice(1)} message sent successfully`,
          unipile_message_id: sentMessage?.id,
        });
      } catch (error) {
        console.error('Error sending via Unipile:', error);

        // Update message status to failed
        await supabase
          .from('outreach_messages')
          .update({
            status: 'failed',
            error_message: error instanceof Error ? error.message : 'Unknown error',
          })
          .eq('id', messageToSend.id);

        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
          { success: false, error: `Failed to send message: ${errorMessage}` },
          { status: 500 }
        );
      }
    } else if (leadData.getsales_contact_id && messageToSend.message_type === 'linkedin') {
      // Send via GetSales for LinkedIn
      try {
        const getsalesClient = getGetSalesClient();

        // Get sender profile UUID from environment
        const senderProfileUuid = process.env.GETSALES_SENDER_PROFILE_UUID;
        if (!senderProfileUuid) {
          throw new Error('GETSALES_SENDER_PROFILE_UUID is not configured');
        }

        console.log('[Send Message] Sending via GetSales API...', {
          automation_mode: automation_mode || 'manual',
          channel: messageToSend.message_type
        });

        // Send via LinkedIn API
        const sentMessage = await getsalesClient.sendMessage({
          sender_profile_uuid: senderProfileUuid,
          lead_uuid: leadData.getsales_contact_id,
          text: messageToSend.content,
        }, automation_mode || 'manual');

        console.log('[Send Message] Message sent successfully via GetSales', {
          uuid: (sentMessage as any).uuid,
          status: (sentMessage as any).status
        });

        // GetSales API returns uuid field instead of id
        const getsalesMessageId = (sentMessage as any).uuid || sentMessage.id;

        // Update message status
        await supabase
          .from('outreach_messages')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            getsales_message_id: getsalesMessageId,
          })
          .eq('id', messageToSend.id);

        // Update lead timestamps
        await supabase
          .from('leads')
          .update({
            last_message_at: new Date().toISOString(),
            draft_reply_msg: null, // Clear draft after sending
            current_tier_followup_count: leadData.current_tier_followup_count + 1,
          })
          .eq('id', leadData.id);

        return NextResponse.json({
          success: true,
          message: 'Message sent successfully',
          getsales_message_id: getsalesMessageId,
        });
      } catch (error) {
        console.error('Error sending via GetSales:', error);

        // Update message status to failed
        await supabase
          .from('outreach_messages')
          .update({
            status: 'failed',
            error_message: error instanceof Error ? error.message : 'Unknown error',
          })
          .eq('id', messageToSend.id);

        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
          { success: false, error: `Failed to send message: ${errorMessage}` },
          { status: 500 }
        );
      }
    } else {
      // Mark as sent locally (no external service)
      await supabase
        .from('outreach_messages')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', messageToSend.id);

      return NextResponse.json({ message: 'Message marked as sent' });
    }
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
