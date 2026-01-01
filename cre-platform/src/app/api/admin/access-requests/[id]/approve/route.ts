import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { logAuditEvent } from "@/lib/supabase/audit"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user has admin permission
    const { data: membership } = await supabase
      .from("client_members")
      .select("role, client_id")
      .eq("user_id", user.id)
      .single()

    if (!membership || membership.role !== "admin") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    // Get the access request
    const { data: accessRequest, error: fetchError } = await supabase
      .from("access_requests")
      .select("*")
      .eq("id", params.id)
      .single()

    if (fetchError || !accessRequest) {
      return NextResponse.json({ error: "Access request not found" }, { status: 404 })
    }

    if (accessRequest.status !== "pending") {
      return NextResponse.json(
        { error: "Access request has already been processed" },
        { status: 400 }
      )
    }

    // Parse the request body for optional data
    const body = await request.json()
    const { role = "viewer", notes } = body

    // Start a transaction-like process
    // 1. Create client
    const { data: newClient, error: clientError } = await supabase
      .from("clients")
      .insert([
        {
          name: accessRequest.company_name,
          client_type: accessRequest.company_type,
          status: "active",
          primary_contact_email: accessRequest.email,
        },
      ])
      .select()
      .single()

    if (clientError) throw clientError

    // 2. Create user in auth (if they don't exist)
    // Note: In a real implementation, you'd send them an invite email
    // For now, we'll create a placeholder password they'll reset
    const tempPassword = Math.random().toString(36).slice(-12) + "A1!"

    const { data: authData, error: authCreateError } = await supabase.auth.admin.createUser({
      email: accessRequest.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name: accessRequest.full_name,
        company_name: accessRequest.company_name,
      },
    })

    // If user already exists, that's okay - we'll use their existing ID
    let userId = authData?.user?.id

    if (authCreateError && authCreateError.message.includes("already registered")) {
      // Get existing user
      const { data: existingUser } = await supabase
        .from("user_profiles")
        .select("user_id")
        .eq("email", accessRequest.email)
        .single()

      if (existingUser) {
        userId = existingUser.user_id
      } else {
        throw new Error("User exists but profile not found")
      }
    } else if (authCreateError) {
      throw authCreateError
    }

    if (!userId) {
      throw new Error("Failed to create or find user")
    }

    // 3. Create user profile
    await supabase.from("user_profiles").upsert(
      {
        user_id: userId,
        email: accessRequest.email,
        full_name: accessRequest.full_name,
        phone: accessRequest.phone,
        company: accessRequest.company_name,
      },
      { onConflict: "user_id" }
    )

    // 4. Create client membership
    const { error: memberError } = await supabase.from("client_members").insert([
      {
        client_id: newClient.id,
        user_id: userId,
        role: role,
        status: "active",
      },
    ])

    if (memberError) throw memberError

    // 5. Update access request status
    const { error: updateError } = await supabase
      .from("access_requests")
      .update({
        status: "approved",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
        reviewer_notes: notes,
      })
      .eq("id", params.id)

    if (updateError) throw updateError

    // Log audit event
    await logAuditEvent({
      userId: user.id,
      clientId: membership.client_id,
      action: "access_request.approved",
      resourceType: "access_request",
      resourceId: params.id,
      details: {
        request_id: params.id,
        approved_email: accessRequest.email,
        new_client_id: newClient.id,
        assigned_role: role,
      },
    })

    // TODO: Send welcome email with temporary password or password reset link
    // This would typically use Resend or similar email service

    return NextResponse.json({
      success: true,
      client_id: newClient.id,
      user_id: userId,
      message: "Access request approved successfully",
    })
  } catch (error: any) {
    console.error("Error approving access request:", error)
    return NextResponse.json(
      { error: error.message || "Failed to approve access request" },
      { status: 500 }
    )
  }
}
