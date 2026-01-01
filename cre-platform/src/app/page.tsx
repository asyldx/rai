import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="max-w-4xl text-center">
        <h1 className="text-4xl font-bold mb-6">
          Off-Market Commercial Real Estate Platform
        </h1>
        <p className="text-xl text-muted-foreground mb-8">
          Enterprise-grade platform for confidential CRE transactions
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/request-access"
            className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:bg-primary/90"
          >
            Request Access
          </Link>
          <Link
            href="/login"
            className="border border-input px-6 py-3 rounded-lg font-medium hover:bg-accent"
          >
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}
