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

    // Parse the request body for rejection reason
    const body = await request.json()
    const { reason } = body

    // Update access request status
    const { error: updateError } = await supabase
      .from("access_requests")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
        reviewer_notes: reason,
      })
      .eq("id", params.id)

    if (updateError) throw updateError

    // Log audit event
    await logAuditEvent({
      userId: user.id,
      clientId: membership.client_id,
      action: "access_request.rejected",
      resourceType: "access_request",
      resourceId: params.id,
      details: {
        request_id: params.id,
        rejected_email: accessRequest.email,
        reason: reason,
      },
    })

    // TODO: Send rejection email to applicant
    // This would typically use Resend or similar email service

    return NextResponse.json({
      success: true,
      message: "Access request rejected",
    })
  } catch (error: any) {
    console.error("Error rejecting access request:", error)
    return NextResponse.json(
      { error: error.message || "Failed to reject access request" },
      { status: 500 }
    )
  }
}
