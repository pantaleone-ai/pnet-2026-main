"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import ChatBrandIcon from "@/features/chat/ChatBrandIcon";

const NAV = [
  { href: "/dashboard", label: "Overview" },
  { href: "/assistant", label: "Assistant" },
  { href: "/knowledge", label: "Knowledge" },
] as const;

function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2">
      <ChatBrandIcon className="size-5" />
      <span className="text-sm font-semibold tracking-tight">
        Pantaleone Chat
      </span>
    </span>
  );
}

function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
      }}
    >
      Sign out
    </Button>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Workspace" className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Workspace shell: narrow sidebar on desktop, Sheet menu on mobile.
 * One nav for /dashboard, /assistant, /knowledge — same routes as before.
 */
export default function AppSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Open navigation"
            >
              Menu
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col gap-4">
            <SheetHeader className="text-left">
              <SheetTitle className="text-base">
                <BrandMark />
              </SheetTitle>
            </SheetHeader>
            <NavLinks onNavigate={() => setOpen(false)} />
            <Separator />
            <div className="mt-auto">
              <SignOutButton />
            </div>
          </SheetContent>
        </Sheet>
        <BrandMark />
        <span className="w-16" aria-hidden="true" />
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border p-4 lg:flex">
        <div className="px-3">
          <BrandMark />
        </div>
        <NavLinks />
        <div className="mt-auto flex flex-col gap-3">
          <Separator />
          <SignOutButton />
        </div>
      </aside>
    </>
  );
}
