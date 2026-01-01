/**
 * Playbook Editor Page
 *
 * Allows admins to edit the outreach playbook markdown
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import Link from 'next/link';

export default function PlaybookEditorPage() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchPlaybook();
  }, []);

  async function fetchPlaybook() {
    try {
      setLoading(true);
      const res = await fetch('/api/outreach/playbook');
      const data = await res.json();
      setContent(data.content || '');
    } catch (error) {
      console.error('Error fetching playbook:', error);
      toast({
        title: 'Error',
        description: 'Failed to load playbook',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    try {
      setSaving(true);

      const res = await fetch('/api/outreach/playbook', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      });

      if (!res.ok) {
        throw new Error('Failed to save playbook');
      }

      toast({
        title: 'Success',
        description: 'Playbook saved successfully',
      });
    } catch (error) {
      console.error('Error saving playbook:', error);
      toast({
        title: 'Error',
        description: 'Failed to save playbook',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading playbook...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Outreach Playbook Editor</CardTitle>
              <CardDescription>
                Edit the AI guidance rules, tone, and message templates
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline">
                <Link href="/dashboard">← Back to Dashboard</Link>
              </Button>
              <Button variant="outline" onClick={fetchPlaybook} disabled={saving}>
                Reset
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1">
                {/* Editor */}
                <div className="border rounded-lg">
                  <div className="bg-gray-100 px-4 py-2 border-b">
                    <span className="text-sm font-medium">Markdown Editor</span>
                  </div>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full h-[600px] p-4 font-mono text-sm focus:outline-none"
                    placeholder="Enter playbook content in Markdown format..."
                  />
                </div>
              </div>

              <div className="flex-1">
                {/* Preview */}
                <div className="border rounded-lg">
                  <div className="bg-gray-100 px-4 py-2 border-b">
                    <span className="text-sm font-medium">Preview</span>
                  </div>
                  <div className="p-4 h-[600px] overflow-y-auto prose prose-sm max-w-none">
                    <div
                      className="markdown-preview"
                      dangerouslySetInnerHTML={{
                        __html: renderMarkdown(content),
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Help text */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Editing Tips:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Use <code className="bg-blue-100 px-1 rounded">{`{{variable_name}}`}</code> for template variables</li>
                <li>• Define message templates under ## Message Templates</li>
                <li>• Update tone and rules under ## Core Rules</li>
                <li>• Changes take effect immediately for new messages</li>
                <li>• Use Markdown syntax for formatting (headers, lists, code blocks, etc.)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Simple markdown renderer (basic implementation)
 * In production, consider using a library like react-markdown or marked
 */
function renderMarkdown(markdown: string): string {
  let html = markdown;

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-4 mb-2">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-6 mb-3">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-8 mb-4">$1</h1>');

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-100 p-3 rounded my-2 overflow-x-auto"><code>$1</code></pre>');
  html = html.replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1 rounded">$1</code>');

  // Lists
  html = html.replace(/^\* (.+)$/gim, '<li class="ml-4">$1</li>');
  html = html.replace(/^- (.+)$/gim, '<li class="ml-4">$1</li>');
  html = html.replace(/^(\d+)\. (.+)$/gim, '<li class="ml-4">$2</li>');

  // Line breaks
  html = html.replace(/\n\n/g, '</p><p class="mb-2">');
  html = html.replace(/\n/g, '<br>');

  return '<div>' + html + '</div>';
}
