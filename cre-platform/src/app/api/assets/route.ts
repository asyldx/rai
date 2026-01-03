import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { logAuditEvent } from "@/lib/supabase/audit"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status") || "active"
    const assetClass = searchParams.get("asset_class")
    const country = searchParams.get("country")
    const limit = parseInt(searchParams.get("limit") || "50")
    const offset = parseInt(searchParams.get("offset") || "0")

    // Build query
    let query = supabase
      .from("assets")
      .select("*", { count: "exact" })
      .eq("status", status)
      .range(offset, offset + limit - 1)

    if (assetClass) {
      query = query.eq("asset_class", assetClass)
    }

    if (country) {
      query = query.eq("country", country)
    }

    const { data, error, count } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      data,
      count,
      limit,
      offset,
    })
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()

    console.log('[Asset Creation] User ID:', user.id, 'Email:', user.email);

    // Get user's client ID (they must be associated with a client to create assets)
    const { data: membership, error: membershipError } = await supabase
      .from("client_members")
      .select("client_id, role")
      .eq("user_id", user.id)
      .maybeSingle()

    console.log('[Asset Creation] Membership query result:', { membership, membershipError });

    if (membershipError) {
      console.error('[Asset Creation] Error fetching membership:', membershipError);
      return NextResponse.json(
        {
          error: "Database error while checking user membership",
          details: membershipError.message
        },
        { status: 500 }
      )
    }

    if (!membership) {
      console.error('[Asset Creation] User has no client membership. User ID:', user.id);

      // Try direct database query to debug
      const { data: directCheck } = await supabase
        .from("client_members")
        .select("*")
        .eq("user_id", user.id);

      console.error('[Asset Creation] Direct membership check:', directCheck);

      return NextResponse.json(
        {
          error: "You must be associated with a client entity to create assets. Please LOG OUT and LOG BACK IN, then try again."
        },
        { status: 403 }
      )
    }

    console.log('[Asset Creation] Using client:', membership.client_id);

    // Create the asset
    const { data: asset, error } = await supabase
      .from("assets")
      .insert([
        {
          ...body,
          seller_client_id: membership.client_id,
          created_by: user.id,
          status: "draft",
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Asset creation error:", error)
      return NextResponse.json({
        error: error.message,
        details: error.details,
        hint: error.hint
      }, { status: 500 })
    }

    // Log the action
    await logAuditEvent({
      action: "asset.created",
      resourceType: "asset",
      resourceId: asset.id,
      userId: user.id,
      clientId: membership.client_id,
      details: {
        assetClass: asset.asset_class,
        city: asset.city,
        country: asset.country,
      },
    })

    return NextResponse.json(asset, { status: 201 })
  } catch (error) {
    console.error("Error creating asset:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
