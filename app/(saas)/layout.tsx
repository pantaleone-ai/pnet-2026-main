/**
 * Neutral SaaS root. Width and navigation belong to the (auth) and (app)
 * groups so each keeps the shell it needs.
 */
export default function SaasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <main id="saas-content" className="flex min-h-screen w-full flex-col">
        {children}
      </main>
    </div>
  );
}
