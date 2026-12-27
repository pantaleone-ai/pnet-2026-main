"use client";

import LogoButton from "@/components/header/shared/LogoButton";
import { SearchButton } from "@/components/header/shared/SearchButton";
import ThemeToggle from "@/components/header/shared/ThemeToggle";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { MailPen } from "lucide-react";
import NAVIGATION_LINKS from "@/config/navigationLinks";
import { cn } from "@/lib/utils";
import type { FC } from "react";
import React, { memo, useCallback } from "react";
import NavigationAiSnippets from "./navigations/ai-snippets/NavigationAiSnippets";
import NavigationBlog from "./navigations/blog/NavigationBlog";
import NavigationConsulting from "./navigations/consulting/NavigationConsulting";
import NavigationShop from "./navigations/shop/NavigationShop";
import { Button } from "@/components/ui/button";
import Link from "next/link";
interface Props {
  activePath: string;
}

// Reusable styles
const navItemStyles = {
  base: "text-md font-semibold transition-colors duration-200",
  active: "bg-accent text-md font-semibold",
};

const navigationComponents: Record<string, React.ComponentType> = {
  Services: NavigationConsulting,
  Consulting: NavigationConsulting,
  Shop: NavigationShop,
  "AI Snippets": NavigationAiSnippets,
  Blog: NavigationBlog,
};

const DesktopHeader: FC<Props> = memo(({ activePath }) => {
  const isActive = useCallback(
    (path: string) => {
      if (path === "/") return activePath === "/";
      if (path === "/blog") return activePath.startsWith("/blog");
      if (path === "/ai-blueprints")
        return activePath.startsWith("/ai-blueprints");
      if (path === "/ai-snippets") return activePath.startsWith("/ai-snippets");

      return activePath === path;
    },
    [activePath],
  );

  const getNavItemClassName = useCallback(
    (path: string) =>
      cn(
        navigationMenuTriggerStyle(),
        isActive(path) ? navItemStyles.active : navItemStyles.base,
      ),
    [isActive],
  );

  const renderNavigationItem = useCallback(
    (link: (typeof NAVIGATION_LINKS)[0]) => {
      const isDropdown =
        link.subNavigationLinks && link.subNavigationLinks.length > 0;

      if (isDropdown) {
        return (
          <NavigationMenuItem key={link.href}>
            <NavigationMenuTrigger
              aria-current={isActive(link.href) ? "page" : undefined}
              className={getNavItemClassName(link.href)}
            >
              {link.label}
            </NavigationMenuTrigger>
            <NavigationMenuContent>
              {(() => {
                const NavContent = navigationComponents[link.label];
                return NavContent ? <NavContent /> : null;
              })()}
            </NavigationMenuContent>
          </NavigationMenuItem>
        );
      }

      return (
        <NavigationMenuItem key={link.href}>
          <NavigationMenuLink
            href={link.href}
            aria-current={isActive(link.href) ? "page" : undefined}
            className={getNavItemClassName(link.href)}
          >
            <div className="flex items-center gap-1">{link.label}</div>
          </NavigationMenuLink>
        </NavigationMenuItem>
      );
    },
    [isActive, getNavItemClassName],
  );

  return (
    <NavigationMenu className="mx-auto hidden w-full max-w-5xl lg:block">
      <div className="flex h-18 w-full items-center justify-between">
        <div className="flex flex-1 justify-start">
          <LogoButton />
        </div>
        <NavigationMenuList
          className="flex items-center gap-5"
          aria-label="Main navigation"
        >
          {NAVIGATION_LINKS.map(renderNavigationItem)}
        </NavigationMenuList>

        <div className="flex flex-1 items-center justify-end gap-1.5">
          <span className="mx-2 flex h-4 w-px bg-border" />
          <SearchButton />
          <span className="mx-2 flex h-4 w-px bg-border" />
          <ThemeToggle />
          <span className="mx-2 flex h-4 w-px bg-border" />
          <Button asChild size="icon-sm" variant="default" aria-label="Contact">
            <Link href="/contact?book=true" aria-label="Contact">
              <MailPen className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </NavigationMenu>
  );
});

DesktopHeader.displayName = "DesktopHeader";

export default DesktopHeader;
