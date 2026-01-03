"use client"

import { useState } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const accessRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  full_name: z.string().min(2, "Full name is required"),
  company_name: z.string().min(2, "Company name is required"),
  company_type: z.enum(["fund", "family_office", "reit", "developer", "broker", "other"]),
  role_requested: z.enum(["buyer", "seller", "intermediary"]),
  phone: z.string().optional(),
  linkedin_url: z.string().url().optional().or(z.literal("")),
  referral_source: z.string().optional(),
  notes: z.string().optional(),
})

type AccessRequestFormValues = z.infer<typeof accessRequestSchema>

export default function RequestAccessPage() {
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const form = useForm<AccessRequestFormValues>({
    resolver: zodResolver(accessRequestSchema),
    defaultValues: {
      email: "",
      full_name: "",
      company_name: "",
      company_type: "fund",
      role_requested: "buyer",
      phone: "",
      linkedin_url: "",
      referral_source: "",
      notes: "",
    },
  })

  async function onSubmit(values: AccessRequestFormValues) {
    try {
      setError(null)
      setLoading(true)

      // Check if Supabase is configured
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL ||
          process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://your-project.supabase.co') {
        setError(
          "Database not configured yet. Please set up Supabase first. " +
          "See NEXT_STEPS.md for instructions. " +
          "Your form data: " + JSON.stringify(values, null, 2)
        )
        setLoading(false)
        return
      }

      const supabase = createClient()

      const { error: insertError } = await supabase
        .from("access_requests")
        .insert([values])

      if (insertError) {
        // Check if it's a connection error
        if (insertError.message.includes('fetch') ||
            insertError.message.includes('Failed to fetch') ||
            insertError.message.includes('NetworkError')) {
          setError(
            "⚠️ Database connection failed. Supabase is not configured yet.\n\n" +
            "To fix this:\n" +
            "1. Create a Supabase project at https://supabase.com\n" +
            "2. Run the database migrations (see NEXT_STEPS.md)\n" +
            "3. Update .env.local with your Supabase credentials\n" +
            "4. Restart the server\n\n" +
            "Your form submission was:\n" +
            JSON.stringify(values, null, 2)
          )
        } else {
          setError(insertError.message)
        }
        return
      }

      setSuccess(true)
      form.reset()
    } catch (err: any) {
      console.error('Form submission error:', err)
      setError(
        "⚠️ Supabase is not configured yet.\n\n" +
        "To enable form submission:\n" +
        "1. Create a Supabase project at https://supabase.com\n" +
        "2. Follow the setup guide in NEXT_STEPS.md\n" +
        "3. Update your .env.local file\n" +
        "4. Restart the development server\n\n" +
        "Error: " + (err.message || "Connection failed")
      )
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Request Submitted!</CardTitle>
            <CardDescription>
              Thank you for your interest. We'll review your application and get back to you within 1-2 business days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button className="w-full">Return to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Request Access</CardTitle>
          <CardDescription>
            Fill out the form below to request access to our platform. All applications are reviewed manually.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {error && (
                <div className="rounded-md bg-destructive/15 p-4 text-sm text-destructive">
                  <pre className="whitespace-pre-wrap font-sans">{error}</pre>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input placeholder="john@example.com" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="company_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Acme Capital" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 (555) 000-0000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="company_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Type *</FormLabel>
                      <FormControl>
                        <select {...field} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2">
                          <option value="fund">Fund</option>
                          <option value="family_office">Family Office</option>
                          <option value="reit">REIT</option>
                          <option value="developer">Developer</option>
                          <option value="broker">Broker</option>
                          <option value="other">Other</option>
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="role_requested"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role *</FormLabel>
                      <FormControl>
                        <select {...field} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2">
                          <option value="buyer">Buyer</option>
                          <option value="seller">Seller</option>
                          <option value="intermediary">Intermediary</option>
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="linkedin_url"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>LinkedIn URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://linkedin.com/in/..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="referral_source"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>How did you hear about us?</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Referral, LinkedIn, Google" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Additional Notes</FormLabel>
                      <FormControl>
                        <textarea
                          {...field}
                          className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2"
                          placeholder="Tell us more about your investment interests..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Submitting..." : "Submit Request"}
                </Button>
                <Link href="/login" className="flex-1">
                  <Button type="button" variant="outline" className="w-full">
                    Already have an account?
                  </Button>
                </Link>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
