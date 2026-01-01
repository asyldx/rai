/**
 * GetSales Sync Page
 *
 * Syncs all leads and messages from GetSales account
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function SyncPage() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{
    leads: number;
    messages: number;
    status: string;
  } | null>(null);

  async function startSync() {
    try {
      setSyncing(true);
      setSyncProgress({
        leads: 0,
        messages: 0,
        status: 'Starting sync...'
      });

      const res = await fetch('/api/outreach/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Sync failed');
      }

      const result = await res.json();

      setSyncProgress({
        leads: result.stats?.synced || 0,
        messages: result.stats?.messages_imported || 0,
        status: 'Sync complete!'
      });

      setTimeout(() => {
        router.push('/outreach');
      }, 2000);
    } catch (error) {
      console.error('Error syncing:', error);
      alert(`Sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setSyncing(false);
      setSyncProgress(null);
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Sync GetSales Data</h1>
          <p className="text-gray-600">Import all leads and messages from your GetSales account</p>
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

      {/* Sync Progress */}
      {syncProgress && (
        <Card className="border-blue-500 bg-blue-50">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{syncProgress.status}</div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-3xl font-bold">{syncProgress.leads}</div>
                  <div className="text-sm text-gray-600">Leads Synced</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">{syncProgress.messages}</div>
                  <div className="text-sm text-gray-600">Messages Synced</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Card */}
      <Card>
        <CardHeader>
          <CardTitle>Sync All Data</CardTitle>
          <CardDescription>
            This will sync all leads and LinkedIn messages from your GetSales account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold mb-2">What will be synced?</h3>
            <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
              <li>All leads/contacts from your GetSales account</li>
              <li>Complete LinkedIn message history</li>
              <li>Lead status and engagement data</li>
              <li>Message timestamps and content</li>
            </ul>
          </div>

          <div className="flex justify-center">
            <Button
              onClick={startSync}
              disabled={syncing}
              size="lg"
              className="w-full md:w-auto"
            >
              {syncing ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Syncing... Please Wait
                </>
              ) : (
                'Start Sync'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">First Time Sync?</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-600">
            <p>The first sync may take a few minutes depending on how many leads and messages you have in GetSales.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Regular Syncing</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-600">
            <p>Run sync regularly to keep your data up to date with the latest messages and lead changes.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
