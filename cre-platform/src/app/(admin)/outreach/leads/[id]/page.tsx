/**
 * Lead Detail Page
 *
 * Shows complete lead information, message history, and automation details
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  company: string | null;
  title: string | null;
  linkedin_url: string | null;
  status: string;
  outreach_mode: string;
  outreach_tier: number;
  current_tier_followup_count: number;
  getsales_contact_id: string | null;
  getsales_automation_id: string | null;
  getsales_tags: string[];
  created_at: string;
  last_message_at: string | null;
  last_reply_at: string | null;
}

interface Message {
  id: string;
  message_type: string;
  direction: string;
  content: string;
  status: string;
  sent_at: string;
  getsales_message_id: string | null;
}

export default function LeadDetailPage() {
  const params = useParams();
  const leadId = params.id as string;

  const [lead, setLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingReply, setGeneratingReply] = useState(false);
  const [draftReply, setDraftReply] = useState<string>('');
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => {
    fetchLeadData();
  }, [leadId]);

  async function fetchLeadData() {
    try {
      setLoading(true);

      // Fetch lead details
      const leadRes = await fetch(`/api/outreach/leads/${leadId}`);
      if (leadRes.ok) {
        const leadData = await leadRes.json();
        setLead(leadData.lead);
        if (leadData.lead.draft_reply_msg) {
          setDraftReply(leadData.lead.draft_reply_msg);
        }
      }

      // Fetch messages
      const messagesRes = await fetch(`/api/outreach/leads/${leadId}/messages`);
      if (messagesRes.ok) {
        const messagesData = await messagesRes.json();
        setMessages(messagesData.messages || []);
      }
    } catch (error) {
      console.error('Error fetching lead data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function generateAIReply(messageId?: string) {
    try {
      setGeneratingReply(true);

      const response = await fetch('/api/outreach/messages/generate-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: leadId,
          message_id: messageId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate reply');
      }

      const data = await response.json();
      setDraftReply(data.generated.content);

      // Refresh messages to show the new draft
      await fetchLeadData();
    } catch (error) {
      console.error('Error generating reply:', error);
      alert('Failed to generate AI reply. Please try again.');
    } finally {
      setGeneratingReply(false);
    }
  }

  async function sendMessage(automationMode: 'manual' | 'auto' = 'manual', channel: 'linkedin' | 'email' | 'telegram' | 'whatsapp' = 'linkedin') {
    if (!draftReply.trim()) {
      alert('Please enter a message');
      return;
    }

    try {
      setSendingMessage(true);

      const response = await fetch('/api/outreach/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: leadId,
          content: draftReply,
          automation_mode: automationMode,
          channel: channel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      // Clear draft and refresh
      setDraftReply('');
      await fetchLeadData();

      // Show success message based on automation mode and channel
      if (channel === 'email') {
        alert('Email sent successfully via Unipile!');
      } else if (channel === 'telegram') {
        alert('Telegram message sent successfully via Unipile!');
      } else if (channel === 'whatsapp') {
        alert('WhatsApp message sent successfully via Unipile!');
      } else if (automationMode === 'manual') {
        alert('Message created successfully!\n\nNext step: Go to GetSales and approve the message to send it to LinkedIn.');
      } else {
        alert('Message sent!\n\nNote: GetSales may require approval settings to be configured for fully automatic sending. Check your GetSales automation settings if the message requires approval.');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert(`Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSendingMessage(false);
    }
  }

  function getStatusBadge(status: string) {
    const colors: Record<string, string> = {
      NEW: 'bg-blue-500',
      QUALIFYING: 'bg-yellow-500',
      CONVERTED: 'bg-green-500',
      DORMANT: 'bg-gray-500',
      OPTED_OUT: 'bg-red-500',
    };

    return (
      <Badge className={colors[status] || 'bg-gray-500'}>
        {status}
      </Badge>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-lg">Loading lead details...</div>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">Lead not found</p>
              <Button asChild>
                <Link href="/outreach">← Back to Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">
            {lead.first_name} {lead.last_name}
          </h1>
          <p className="text-gray-600">{lead.company}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard">← Back to Dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/outreach">← Back to Outreach</Link>
          </Button>
        </div>
      </div>

      {/* Lead Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Lead Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="text-sm font-medium text-gray-500">Status</div>
              <div className="mt-1">{getStatusBadge(lead.status)}</div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Outreach Mode</div>
              <div className="mt-1">
                <Badge variant={lead.outreach_mode === 'fully-automatic' ? 'default' : 'outline'}>
                  {lead.outreach_mode === 'fully-automatic' ? 'Fully Automatic' : 'Semi-Automatic'}
                </Badge>
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Email</div>
              <div className="mt-1">{lead.email || 'Not provided'}</div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Title</div>
              <div className="mt-1">{lead.title || 'Not provided'}</div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">LinkedIn</div>
              <div className="mt-1">
                {lead.linkedin_url ? (
                  <a
                    href={lead.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View Profile
                  </a>
                ) : (
                  'Not provided'
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Outreach Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="text-sm font-medium text-gray-500">Current Tier</div>
              <div className="mt-1 text-2xl font-bold">Tier {lead.outreach_tier}</div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Follow-ups Sent</div>
              <div className="mt-1 text-2xl font-bold">
                {lead.current_tier_followup_count} / 4
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Last Message</div>
              <div className="mt-1">
                {lead.last_message_at
                  ? new Date(lead.last_message_at).toLocaleString()
                  : 'No messages yet'}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Last Reply</div>
              <div className="mt-1">
                {lead.last_reply_at ? (
                  <span className="text-green-600 font-medium">
                    {new Date(lead.last_reply_at).toLocaleString()}
                  </span>
                ) : (
                  'No reply yet'
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* GetSales Information */}
      <Card>
        <CardHeader>
          <CardTitle>GetSales Integration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm font-medium text-gray-500">Contact ID</div>
              <div className="mt-1 font-mono text-sm">
                {lead.getsales_contact_id || 'Not synced'}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Automation ID</div>
              <div className="mt-1 font-mono text-sm">
                {lead.getsales_automation_id || 'Not assigned'}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-500">Tags</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {lead.getsales_tags && lead.getsales_tags.length > 0 ? (
                  lead.getsales_tags.map((tag, i) => (
                    <Badge key={i} variant="outline">
                      {tag}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-500">No tags</span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Message History */}
      <Card>
        <CardHeader>
          <CardTitle>Message History</CardTitle>
          <CardDescription>
            {messages.length} message{messages.length !== 1 ? 's' : ''} in conversation
          </CardDescription>
        </CardHeader>
        <CardContent>
          {messages.length > 0 ? (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`p-4 rounded-lg ${
                    message.direction === 'inbound'
                      ? 'bg-blue-50 border border-blue-200'
                      : 'bg-gray-50 border border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex gap-2">
                      <Badge
                        variant={message.direction === 'inbound' ? 'default' : 'outline'}
                      >
                        {message.direction === 'inbound' ? 'Received' : 'Sent'}
                      </Badge>
                      <Badge variant="outline">{message.message_type}</Badge>
                      <Badge variant="outline">{message.status}</Badge>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(message.sent_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-gray-800 whitespace-pre-wrap">{message.content}</div>
                  {message.getsales_message_id && (
                    <div className="mt-2 text-xs text-gray-400 font-mono">
                      GetSales ID: {message.getsales_message_id}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-gray-500 mb-4">
                No messages yet. Messages will appear here when outreach begins.
              </div>
              {lead.getsales_contact_id && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200 max-w-md mx-auto">
                  <p className="text-sm text-blue-800 mb-2">
                    This lead is synced with GetSales (Contact ID: {lead.getsales_contact_id})
                  </p>
                  <p className="text-xs text-blue-600">
                    Messages from GetSales will appear here once they are synced via webhooks or manual sync.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Compose Reply */}
      {messages.some((m) => m.direction === 'inbound') && (
        <Card>
          <CardHeader>
            <CardTitle>Compose Reply</CardTitle>
            <CardDescription>
              Write your message or generate an AI-powered response
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <textarea
                className="w-full min-h-[150px] p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                placeholder="Type your message here or click 'Generate AI Reply' to create one automatically..."
                value={draftReply}
                onChange={(e) => setDraftReply(e.target.value)}
                disabled={generatingReply}
              />
            </div>
            <div className="flex justify-between items-center">
              <Button
                onClick={() => generateAIReply()}
                disabled={generatingReply || sendingMessage}
                variant="outline"
              >
                {generatingReply ? 'Generating...' : 'Generate AI Reply'}
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setDraftReply('')}
                  disabled={!draftReply || sendingMessage || generatingReply}
                >
                  Clear
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      disabled={!draftReply.trim() || sendingMessage || generatingReply}
                      variant="default"
                      className="min-w-[140px]"
                    >
                      {sendingMessage ? 'Sending...' : 'Send Message'}
                      <ChevronDown className="ml-2 h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-[280px]">
                    <DropdownMenuItem
                      onClick={() => sendMessage('manual', 'linkedin')}
                      disabled={sendingMessage || generatingReply}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium">Queue for Approval (LinkedIn)</div>
                        <div className="text-xs text-gray-500">
                          Create draft in GetSales - requires manual approval before sending
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => sendMessage('auto', 'linkedin')}
                      disabled={sendingMessage || generatingReply}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium">Send Immediately (LinkedIn)</div>
                        <div className="text-xs text-gray-500">
                          Send to LinkedIn automatically without approval
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => sendMessage('auto', 'email')}
                      disabled={sendingMessage || generatingReply}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium">Send via Email</div>
                        <div className="text-xs text-gray-500">
                          Send email message via Unipile
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => sendMessage('auto', 'telegram')}
                      disabled={sendingMessage || generatingReply}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium">Send via Telegram</div>
                        <div className="text-xs text-gray-500">
                          Send Telegram message via Unipile
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => sendMessage('auto', 'whatsapp')}
                      disabled={sendingMessage || generatingReply}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium">Send via WhatsApp</div>
                        <div className="text-xs text-gray-500">
                          Send WhatsApp message via Unipile
                        </div>
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
