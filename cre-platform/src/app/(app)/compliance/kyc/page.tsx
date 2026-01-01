"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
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

const kycSchema = z.object({
  entity_name: z.string().min(2, "Entity name is required"),
  entity_type: z.enum(["individual", "corporate", "trust", "partnership"]),
  registration_number: z.string().optional(),
  tax_id: z.string().min(1, "Tax ID is required"),
  country_of_incorporation: z.string().min(1, "Country is required"),
  business_address: z.string().min(1, "Business address is required"),
  city: z.string().min(1, "City is required"),
  postal_code: z.string().min(1, "Postal code is required"),
  country: z.string().min(1, "Country is required"),
  authorized_person_name: z.string().min(1, "Authorized person name is required"),
  authorized_person_title: z.string().min(1, "Title is required"),
  authorized_person_email: z.string().email("Valid email is required"),
  authorized_person_phone: z.string().min(1, "Phone is required"),
  source_of_funds: z.string().min(10, "Please describe source of funds (min 10 characters)"),
  purpose_of_investment: z.string().min(10, "Please describe purpose (min 10 characters)"),
  expected_transaction_volume_eur: z.string().min(1, "Expected volume is required"),
  pep_status: z.enum(["yes", "no"]),
  sanctions_check: z.enum(["yes", "no"]),
})

type KYCFormValues = z.infer<typeof kycSchema>

export default function KYCApplicationPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clientId, setClientId] = useState<string | null>(null)
  const [existingApplication, setExistingApplication] = useState<any>(null)

  const form = useForm<KYCFormValues>({
    resolver: zodResolver(kycSchema),
    defaultValues: {
      entity_name: "",
      entity_type: "corporate",
      registration_number: "",
      tax_id: "",
      country_of_incorporation: "",
      business_address: "",
      city: "",
      postal_code: "",
      country: "",
      authorized_person_name: "",
      authorized_person_title: "",
      authorized_person_email: "",
      authorized_person_phone: "",
      source_of_funds: "",
      purpose_of_investment: "",
      expected_transaction_volume_eur: "",
      pep_status: "no",
      sanctions_check: "no",
    },
  })

  useEffect(() => {
    loadClientAndApplication()
  }, [])

  async function loadClientAndApplication() {
    try {
      setLoading(true)
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push("/login")
        return
      }

      // Get user's client ID
      const { data: membership } = await supabase
        .from("client_members")
        .select("client_id")
        .eq("user_id", user.id)
        .single()

      if (!membership) {
        setError("No client association found")
        return
      }

      setClientId(membership.client_id)

      // Check for existing KYC application
      const { data: existingKYC } = await supabase
        .from("kyc_applications")
        .select("*")
        .eq("client_id", membership.client_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single()

      if (existingKYC) {
        setExistingApplication(existingKYC)
        // Pre-fill form with existing data
        form.reset({
          entity_name: existingKYC.entity_name || "",
          entity_type: existingKYC.entity_type || "corporate",
          registration_number: existingKYC.registration_number || "",
          tax_id: existingKYC.tax_id || "",
          country_of_incorporation: existingKYC.country_of_incorporation || "",
          business_address: existingKYC.business_address || "",
          city: existingKYC.city || "",
          postal_code: existingKYC.postal_code || "",
          country: existingKYC.country || "",
          authorized_person_name: existingKYC.authorized_person_name || "",
          authorized_person_title: existingKYC.authorized_person_title || "",
          authorized_person_email: existingKYC.authorized_person_email || "",
          authorized_person_phone: existingKYC.authorized_person_phone || "",
          source_of_funds: existingKYC.source_of_funds || "",
          purpose_of_investment: existingKYC.purpose_of_investment || "",
          expected_transaction_volume_eur: existingKYC.expected_transaction_volume_eur?.toString() || "",
          pep_status: existingKYC.pep_status ? "yes" : "no",
          sanctions_check: existingKYC.sanctions_check_passed ? "yes" : "no",
        })
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function onSubmit(values: KYCFormValues) {
    try {
      setLoading(true)
      setError(null)

      if (!clientId) {
        throw new Error("No client association found")
      }

      const supabase = createClient()

      const payload = {
        client_id: clientId,
        entity_name: values.entity_name,
        entity_type: values.entity_type,
        registration_number: values.registration_number || null,
        tax_id: values.tax_id,
        country_of_incorporation: values.country_of_incorporation,
        business_address: values.business_address,
        city: values.city,
        postal_code: values.postal_code,
        country: values.country,
        authorized_person_name: values.authorized_person_name,
        authorized_person_title: values.authorized_person_title,
        authorized_person_email: values.authorized_person_email,
        authorized_person_phone: values.authorized_person_phone,
        source_of_funds: values.source_of_funds,
        purpose_of_investment: values.purpose_of_investment,
        expected_transaction_volume_eur: parseFloat(values.expected_transaction_volume_eur),
        pep_status: values.pep_status === "yes",
        sanctions_check_passed: values.sanctions_check === "yes",
        kyc_status: "submitted",
      }

      const { data, error: submitError } = await supabase
        .from("kyc_applications")
        .insert([payload])
        .select()
        .single()

      if (submitError) throw submitError

      // TODO: Trigger AML screening API
      // TODO: Upload documents (separate flow)

      alert("KYC application submitted successfully!")
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading && !form.formState.isDirty) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>KYC Application</CardTitle>
            <CardDescription>
              Complete your Know Your Customer (KYC) application to participate in transactions
            </CardDescription>
            {existingApplication && (
              <div className="mt-2 rounded-md bg-blue-50 p-3 text-sm text-blue-700">
                You have a previous application with status: <strong>{existingApplication.kyc_status}</strong>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {error && (
                  <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                    {error}
                  </div>
                )}

                {/* Entity Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Entity Information</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <FormField
                      control={form.control}
                      name="entity_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Entity Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Company XYZ Ltd" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="entity_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Entity Type *</FormLabel>
                          <FormControl>
                            <select
                              {...field}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            >
                              <option value="individual">Individual</option>
                              <option value="corporate">Corporate</option>
                              <option value="trust">Trust</option>
                              <option value="partnership">Partnership</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="registration_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Registration Number</FormLabel>
                          <FormControl>
                            <Input placeholder="123456789" {...field} />
                          </FormControl>
                          <FormDescription>Company registration or ID number</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="tax_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tax ID / VAT Number *</FormLabel>
                          <FormControl>
                            <Input placeholder="ATU12345678" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="country_of_incorporation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country of Incorporation *</FormLabel>
                          <FormControl>
                            <Input placeholder="Austria" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Business Address */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Business Address</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <FormField
                      control={form.control}
                      name="business_address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Street Address *</FormLabel>
                          <FormControl>
                            <Input placeholder="123 Main Street" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City *</FormLabel>
                            <FormControl>
                              <Input placeholder="Vienna" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="postal_code"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Postal Code *</FormLabel>
                            <FormControl>
                              <Input placeholder="1010" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country *</FormLabel>
                          <FormControl>
                            <Input placeholder="Austria" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Authorized Person */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Authorized Person</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <FormField
                      control={form.control}
                      name="authorized_person_name"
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
                      name="authorized_person_title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title *</FormLabel>
                          <FormControl>
                            <Input placeholder="Managing Director" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="authorized_person_email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email *</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="john@company.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="authorized_person_phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone *</FormLabel>
                            <FormControl>
                              <Input placeholder="+43 1 234 5678" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Financial Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Financial Information</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <FormField
                      control={form.control}
                      name="source_of_funds"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Source of Funds *</FormLabel>
                          <FormControl>
                            <textarea
                              {...field}
                              rows={3}
                              placeholder="Describe the source of funds for this investment..."
                              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            />
                          </FormControl>
                          <FormDescription>
                            Please provide details about where the investment funds originate
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="purpose_of_investment"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Purpose of Investment *</FormLabel>
                          <FormControl>
                            <textarea
                              {...field}
                              rows={3}
                              placeholder="Describe your investment objectives..."
                              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="expected_transaction_volume_eur"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expected Transaction Volume (EUR) *</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="5000000" {...field} />
                          </FormControl>
                          <FormDescription>
                            Estimated total investment volume over the next 12 months
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Compliance Declarations */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Compliance Declarations</h3>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="pep_status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Politically Exposed Person (PEP) Status *</FormLabel>
                          <FormControl>
                            <select
                              {...field}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            >
                              <option value="no">No - Not a PEP</option>
                              <option value="yes">Yes - I am or am related to a PEP</option>
                            </select>
                          </FormControl>
                          <FormDescription>
                            A PEP is someone who holds a prominent public position or is closely related to such a person
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="sanctions_check"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sanctions Declaration *</FormLabel>
                          <FormControl>
                            <select
                              {...field}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            >
                              <option value="yes">I confirm no sanctions apply</option>
                              <option value="no">Sanctions may apply</option>
                            </select>
                          </FormControl>
                          <FormDescription>
                            Confirm that you/your entity are not subject to any international sanctions
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-4 pt-4">
                  <Button type="button" variant="outline" onClick={() => router.push("/dashboard")}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Submitting..." : "Submit KYC Application"}
                  </Button>
                </div>

                <div className="rounded-md bg-muted p-4 text-sm">
                  <p className="font-semibold mb-2">Next Steps:</p>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                    <li>Submit this application form</li>
                    <li>Upload required documents (ID, proof of address, articles of incorporation)</li>
                    <li>Wait for compliance team review (typically 2-5 business days)</li>
                    <li>Receive approval notification via email</li>
                  </ol>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
