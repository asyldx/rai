/**
 * Outreach Management Dashboard (Admin)
 *
 * Main dashboard for managing leads, campaigns, and outreach automation
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  company: string | null;
  status: string;
  outreach_mode: string;
  outreach_tier: number;
  current_tier_followup_count: number;
  draft_reply_msg: string | null;
  last_message_at: string | null;
  last_reply_at: string | null;
  getsales_tags: string[];
  getsales_automation_id: string | null;
}

interface Campaign {
  id: string;
  name: string;
  status: string;
  channel: string;
  total_leads: number;
  messages_sent: number;
  replies_received: number;
  created_at: string;
}

interface Automation {
  id: string;
  uuid: string;
  name: string;
  status: string;
  created_at?: string;
  updated_at?: string;
}

export default function OutreachDashboardPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [automations, setAutomations] = useState<Record<string, string>>({});
  const [automationsList, setAutomationsList] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingBulkReplies, setGeneratingBulkReplies] = useState(false);
  const [selectedLead, setSelectedLead] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalLeads: 0,
    activeLeads: 0,
    needsReview: 0,
    dormant: 0,
    totalMessages: 0,
    respondedLeads: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      // Fetch leads (increased limit)
      const leadsRes = await fetch('/api/outreach/leads?limit=10000');
      const leadsData = await leadsRes.json();
      setLeads(leadsData.leads || []);

      // Fetch campaigns
      const campaignsRes = await fetch('/api/outreach/campaigns');
      const campaignsData = await campaignsRes.json();
      setCampaigns(campaignsData.campaigns || []);

      // Fetch automations and create ID-to-name mapping
      const automationsRes = await fetch('/api/outreach/automations');
      const automationsData = await automationsRes.json();
      const automationsMap: Record<string, string> = {};
      (automationsData.automations || []).forEach((auto: any) => {
        automationsMap[auto.uuid || auto.id] = auto.name || auto.title || `Automation ${auto.id}`;
      });
      setAutomations(automationsMap);
      setAutomationsList(automationsData.automations || []);

      // Fetch total message count
      const messagesRes = await fetch('/api/outreach/messages/stats');
      const messagesData = await messagesRes.json();
      const totalMessages = messagesData.total || 0;

      // Calculate stats
      const totalLeads = leadsData.leads?.length || 0;
      const activeLeads = leadsData.leads?.filter(
        (l: Lead) => l.status === 'NEW' || l.status === 'QUALIFYING'
      ).length || 0;
      const needsReview = leadsData.leads?.filter(
        (l: Lead) => l.getsales_tags?.includes('NeedAnswer') || l.draft_reply_msg
      ).length || 0;
      const dormant = leadsData.leads?.filter((l: Lead) => l.status === 'DORMANT').length || 0;
      const respondedLeads = leadsData.leads?.filter((l: Lead) => l.last_reply_at).length || 0;

      setStats({
        totalLeads,
        activeLeads,
        needsReview,
        dormant,
        totalMessages,
        respondedLeads,
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function generateBulkReplies() {
    if (!confirm('Generate AI replies for all leads with unanswered messages? This may take a few minutes.')) {
      return;
    }

    try {
      setGeneratingBulkReplies(true);

      const response = await fetch('/api/outreach/messages/generate-bulk-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Failed to generate bulk replies');
      }

      const data = await response.json();
      alert(`Successfully generated ${data.generated} AI replies!`);

      // Refresh data
      await fetchData();
    } catch (error) {
      console.error('Error generating bulk replies:', error);
      alert('Failed to generate bulk replies. Please try again.');
    } finally {
      setGeneratingBulkReplies(false);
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

  function getModeBadge(mode: string) {
    return (
      <Badge variant={mode === 'fully-automatic' ? 'default' : 'outline'}>
        {mode === 'fully-automatic' ? 'Auto' : 'Semi'}
      </Badge>
    );
  }

  async function startAutomation(leadId: string, flowUuid: string) {
    try {
      const response = await fetch(`/api/outreach/leads/${leadId}/start-automation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flow_uuid: flowUuid }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Failed to start automation: ${error.error}`);
        return;
      }

      alert('Automation started successfully!');
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error starting automation:', error);
      alert('Failed to start automation');
    }
  }

  async function stopAutomation(leadId: string, flowUuids: string[]) {
    try {
      const response = await fetch(`/api/outreach/leads/${leadId}/stop-automation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flow_uuids: flowUuids }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Failed to stop automation: ${error.error}`);
        return;
      }

      alert('Automation stopped successfully!');
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error stopping automation:', error);
      alert('Failed to stop automation');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Outreach Management</h1>
          <p className="text-gray-600">Manage LinkedIn outreach campaigns and leads</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard">← Back to Dashboard</Link>
          </Button>
          <Button
            variant="outline"
            onClick={generateBulkReplies}
            disabled={generatingBulkReplies || stats.respondedLeads === 0}
          >
            {generatingBulkReplies ? 'Generating...' : 'Generate All AI Replies'}
          </Button>
          <Button asChild variant="outline">
            <Link href="/outreach/sync">Sync Automation</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/outreach/playbook">Edit Playbook</Link>
          </Button>
          <Button asChild>
            <Link href="/outreach/leads/new">Add Lead</Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalLeads}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Responded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.respondedLeads}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Messages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{stats.totalMessages}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Needs Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">{stats.needsReview}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Dormant</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-600">{stats.dormant}</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="leads" className="space-y-4">
        <TabsList>
          <TabsTrigger value="leads">All Leads</TabsTrigger>
          <TabsTrigger value="messages">
            Messages ({stats.totalMessages})
          </TabsTrigger>
          <TabsTrigger value="responded">
            Responders ({stats.respondedLeads})
          </TabsTrigger>
          <TabsTrigger value="automations">By Automation</TabsTrigger>
          <TabsTrigger value="manage-automations">Manage Automations</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="review">Needs Review ({stats.needsReview})</TabsTrigger>
        </TabsList>

        {/* Leads Tab */}
        <TabsContent value="leads">
          <Card>
            <CardHeader>
              <CardTitle>All Leads</CardTitle>
              <CardDescription>Manage and monitor all outreach leads</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">
                          {lead.first_name} {lead.last_name}
                        </h3>
                        {getStatusBadge(lead.status)}
                        {getModeBadge(lead.outreach_mode)}
                      </div>
                      <p className="text-sm text-gray-600">{lead.company}</p>
                      <div className="flex gap-4 mt-2 text-xs text-gray-500">
                        <span>Tier {lead.outreach_tier}</span>
                        <span>Follow-up {lead.current_tier_followup_count}/4</span>
                        {lead.last_reply_at && (
                          <span className="text-green-600">
                            Replied {new Date(lead.last_reply_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {lead.draft_reply_msg && (
                        <Badge variant="outline" className="bg-yellow-50">
                          Draft Ready
                        </Badge>
                      )}
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/outreach/leads/${lead.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                ))}

                {leads.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No leads yet. Sync an automation or add leads manually.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Messages Tab */}
        <TabsContent value="messages">
          <Card>
            <CardHeader>
              <CardTitle>All Messages</CardTitle>
              <CardDescription>
                Leads with message conversations (showing leads who have messages)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {leads
                  .filter((lead) => lead.last_message_at)
                  .sort((a, b) =>
                    new Date(b.last_message_at!).getTime() - new Date(a.last_message_at!).getTime()
                  )
                  .map((lead) => (
                    <div
                      key={lead.id}
                      className={`flex items-center justify-between p-4 border rounded-lg ${
                        lead.last_reply_at ? 'bg-green-50 border-green-200' : 'bg-gray-50'
                      } hover:bg-opacity-70`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">
                            {lead.first_name} {lead.last_name}
                          </h3>
                          {getStatusBadge(lead.status)}
                          {getModeBadge(lead.outreach_mode)}
                          {lead.last_reply_at && (
                            <Badge className="bg-green-600">Responded</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">{lead.company}</p>
                        <div className="flex gap-4 mt-2 text-xs text-gray-500">
                          <span>Tier {lead.outreach_tier}</span>
                          <span>Follow-up {lead.current_tier_followup_count}/4</span>
                          <span className="font-medium">
                            Last message: {new Date(lead.last_message_at!).toLocaleString()}
                          </span>
                          {lead.last_reply_at && (
                            <span className="text-green-700 font-medium">
                              Last reply: {new Date(lead.last_reply_at).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/outreach/leads/${lead.id}`}>View Messages</Link>
                        </Button>
                      </div>
                    </div>
                  ))}

                {leads.filter((l) => l.last_message_at).length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No messages yet. Messages will appear here after sync.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Active Responders Tab */}
        <TabsContent value="responded">
          <Card>
            <CardHeader>
              <CardTitle>Active Responders</CardTitle>
              <CardDescription>Leads who have replied to outreach messages</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {leads
                  .filter((lead) => lead.last_reply_at)
                  .sort((a, b) =>
                    new Date(b.last_reply_at!).getTime() - new Date(a.last_reply_at!).getTime()
                  )
                  .map((lead) => (
                    <div
                      key={lead.id}
                      className="flex items-center justify-between p-4 border rounded-lg bg-green-50 hover:bg-green-100"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">
                            {lead.first_name} {lead.last_name}
                          </h3>
                          {getStatusBadge(lead.status)}
                          {getModeBadge(lead.outreach_mode)}
                          <Badge className="bg-green-600">Responded</Badge>
                        </div>
                        <p className="text-sm text-gray-600">{lead.company}</p>
                        <div className="flex gap-4 mt-2 text-xs text-gray-500">
                          <span>Tier {lead.outreach_tier}</span>
                          <span>Follow-up {lead.current_tier_followup_count}/4</span>
                          <span className="text-green-700 font-medium">
                            Last reply: {new Date(lead.last_reply_at!).toLocaleString()}
                          </span>
                          {lead.getsales_automation_id && (
                            <span className="font-mono text-xs">
                              Automation: {lead.getsales_automation_id.substring(0, 20)}...
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/outreach/leads/${lead.id}`}>View Conversation</Link>
                        </Button>
                      </div>
                    </div>
                  ))}

                {leads.filter((l) => l.last_reply_at).length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No responses yet. Keep engaging with your leads!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* By Automation Tab */}
        <TabsContent value="automations">
          <Card>
            <CardHeader>
              <CardTitle>Leads by Automation</CardTitle>
              <CardDescription>Organized by GetSales automation</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Group leads by automation */}
                {Object.entries(
                  leads.reduce((acc, lead) => {
                    const automationId = lead.getsales_automation_id || 'No Automation';
                    if (!acc[automationId]) {
                      acc[automationId] = [];
                    }
                    acc[automationId].push(lead);
                    return acc;
                  }, {} as Record<string, typeof leads>)
                ).map(([automationId, automationLeads]) => (
                  <div key={automationId} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg">
                          {automationId === 'No Automation'
                            ? 'No Automation'
                            : (automations[automationId] || automationId)}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {automationLeads.length} lead{automationLeads.length !== 1 ? 's' : ''} •
                          {' '}{automationLeads.filter(l => l.last_reply_at).length} responded
                        </p>
                      </div>
                      <Badge variant="outline">
                        {Math.round(
                          (automationLeads.filter(l => l.last_reply_at).length /
                          automationLeads.length) * 100
                        )}% response rate
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      {automationLeads.slice(0, 5).map((lead) => (
                        <div
                          key={lead.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {lead.first_name} {lead.last_name}
                              </span>
                              {lead.last_reply_at && (
                                <Badge className="bg-green-600 text-xs">Replied</Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">{lead.company}</p>
                          </div>
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/outreach/leads/${lead.id}`}>View</Link>
                          </Button>
                        </div>
                      ))}
                      {automationLeads.length > 5 && (
                        <div className="text-center text-sm text-gray-500 pt-2">
                          + {automationLeads.length - 5} more leads
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {leads.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No leads yet. Sync an automation to get started.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manage Automations Tab */}
        <TabsContent value="manage-automations">
          <Card>
            <CardHeader>
              <CardTitle>Manage Automations</CardTitle>
              <CardDescription>Start or stop GetSales automations for leads</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {automationsList.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    No automations available. Check your GetSales account.
                  </div>
                ) : (
                  automationsList.map((automation) => (
                    <div key={automation.uuid} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-lg">{automation.name}</h3>
                          <p className="text-sm text-gray-500">
                            {automation.status} • {automation.uuid}
                          </p>
                        </div>
                        <Badge variant="outline">
                          {leads.filter(l => l.getsales_automation_id === automation.uuid).length} active leads
                        </Badge>
                      </div>

                      {/* Select lead to start automation */}
                      <div className="mb-4 p-4 bg-gray-50 rounded">
                        <h4 className="font-medium mb-2 text-sm">Start automation for a lead:</h4>
                        <div className="flex gap-2">
                          <select
                            className="flex-1 border rounded px-3 py-2 text-sm"
                            value={selectedLead || ''}
                            onChange={(e) => setSelectedLead(e.target.value)}
                          >
                            <option value="">Select a lead...</option>
                            {leads
                              .filter(l => l.getsales_contact_id && !l.getsales_automation_id)
                              .map((lead) => (
                                <option key={lead.id} value={lead.id}>
                                  {lead.first_name} {lead.last_name} - {lead.company || 'No company'}
                                </option>
                              ))}
                          </select>
                          <Button
                            size="sm"
                            disabled={!selectedLead}
                            onClick={() => {
                              if (selectedLead) {
                                startAutomation(selectedLead, automation.uuid);
                                setSelectedLead(null);
                              }
                            }}
                          >
                            Start
                          </Button>
                        </div>
                      </div>

                      {/* Active leads */}
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">Active leads in this automation:</h4>
                        {leads
                          .filter(l => l.getsales_automation_id === automation.uuid)
                          .map((lead) => (
                            <div
                              key={lead.id}
                              className="flex items-center justify-between p-3 bg-white border rounded-md"
                            >
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">
                                    {lead.first_name} {lead.last_name}
                                  </span>
                                  {lead.last_reply_at && (
                                    <Badge className="bg-green-600 text-xs">Replied</Badge>
                                  )}
                                </div>
                                <p className="text-xs text-gray-500">{lead.company}</p>
                              </div>
                              <div className="flex gap-2">
                                <Button asChild variant="ghost" size="sm">
                                  <Link href={`/outreach/leads/${lead.id}`}>View</Link>
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => stopAutomation(lead.id, [automation.uuid])}
                                >
                                  Stop
                                </Button>
                              </div>
                            </div>
                          ))}
                        {leads.filter(l => l.getsales_automation_id === automation.uuid).length === 0 && (
                          <div className="text-center py-4 text-sm text-gray-500">
                            No leads currently in this automation
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Campaigns Tab */}
        <TabsContent value="campaigns">
          <Card>
            <CardHeader>
              <CardTitle>Campaigns</CardTitle>
              <CardDescription>Active outreach campaigns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {campaigns.map((campaign) => (
                  <div
                    key={campaign.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{campaign.name}</h3>
                        <Badge>{campaign.status}</Badge>
                        <Badge variant="outline">{campaign.channel}</Badge>
                      </div>
                      <div className="flex gap-6 mt-2 text-sm text-gray-600">
                        <span>{campaign.total_leads} leads</span>
                        <span>{campaign.messages_sent} sent</span>
                        <span>{campaign.replies_received} replies</span>
                      </div>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/outreach/campaigns/${campaign.id}`}>Manage</Link>
                    </Button>
                  </div>
                ))}

                {campaigns.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No campaigns yet. Sync a GetSales automation to get started.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Needs Review Tab */}
        <TabsContent value="review">
          <Card>
            <CardHeader>
              <CardTitle>Needs Review</CardTitle>
              <CardDescription>Leads requiring manual attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {leads
                  .filter(
                    (l) => l.getsales_tags?.includes('NeedAnswer') || l.draft_reply_msg
                  )
                  .map((lead) => (
                    <div
                      key={lead.id}
                      className="flex items-center justify-between p-4 border rounded-lg bg-yellow-50"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">
                            {lead.first_name} {lead.last_name}
                          </h3>
                          {lead.draft_reply_msg && (
                            <Badge variant="outline">Draft Ready</Badge>
                          )}
                          {lead.getsales_tags?.includes('NeedAnswer') && (
                            <Badge variant="outline">Needs Answer</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">{lead.company}</p>
                      </div>
                      <Button asChild>
                        <Link href={`/outreach/leads/${lead.id}`}>Review</Link>
                      </Button>
                    </div>
                  ))}

                {stats.needsReview === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    All caught up! No leads need review.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
