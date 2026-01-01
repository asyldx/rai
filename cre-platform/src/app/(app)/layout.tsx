import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  async function signOut() {
    "use server"
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect("/login")
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Navigation */}
      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="flex items-center space-x-8">
            <Link href="/dashboard" className="text-xl font-bold">
              CRE Platform
            </Link>
            <div className="flex space-x-4">
              <Link
                href="/dashboard"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Dashboard
              </Link>
              <Link
                href="/assets"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Assets
              </Link>
              <Link
                href="/assets/extract"
                className="text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                AI Extract
              </Link>
              <Link
                href="/deals"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Deals
              </Link>
              <Link
                href="/investors/matches"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Matches
              </Link>
              <Link
                href="/compliance/kyc"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                KYC
              </Link>
              <Link
                href="/outreach"
                className="text-sm font-medium text-purple-600 hover:text-purple-800"
              >
                Outreach
              </Link>
              <Link
                href="/admin/access-requests"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Admin
              </Link>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">{user.email}</span>
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm">
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t bg-white py-4">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-gray-600">
          © 2025 CRE Platform. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
