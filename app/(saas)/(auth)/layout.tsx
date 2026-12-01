import Link from "next/link";

/**
 * Narrow centered shell for the auth pages. Matches the previous SaaS
 * layout width so signup/login visuals do not change.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-10">
      <Link
        href="https://www.pantaleone.net"
        className="mb-8 text-sm text-muted-foreground hover:underline"
      >
        ← pantaleone.net
      </Link>
      {children}
    </div>
  );
}
