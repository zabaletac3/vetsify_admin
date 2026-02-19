"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/atoms/button";

export type NavLink = { href: string; label: string };
export type ReviewNavigationProps = {
  links: NavLink[];
  className?: string;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  variant?: "navigation" | "local";
};

export default function ReviewNavigation({
  links,
  className,
  activeTab: externalActiveTab,
  onTabChange,
  variant = "navigation",
}: ReviewNavigationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const currentActiveTab = externalActiveTab || pathname;

  useEffect(() => {
    const activeIndex = links.findIndex((link) =>
      variant === "local"
        ? link.href === currentActiveTab
        : pathname === link.href,
    );
    if (activeIndex !== -1 && buttonRefs.current[activeIndex]) {
      const button = buttonRefs.current[activeIndex]!;
      setIndicatorStyle({ left: button.offsetLeft, width: button.offsetWidth });
    }
  }, [pathname, links, currentActiveTab, variant]);

  const handleClick = (href: string) => {
    if (variant === "local" && onTabChange) {
      onTabChange(href);
    } else {
      router.push(href);
    }
  };

  return (
    <div className={`border-b overflow-x-auto ${className}`}>
      <div className="flex space-x-1 relative">
        {links.map((link, index) => {
          const isActive =
            variant === "local"
              ? currentActiveTab === link.href
              : pathname === link.href;
          return (
            <Button
              key={link.href}
              ref={(el) => {
                if (el) buttonRefs.current[index] = el;
              }}
              variant="ghost"
              className={`py-1.5 relative transition-all ${isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => handleClick(link.href)}
            >
              {link.label}
            </Button>
          );
        })}
        <div
          className="absolute bottom-0 h-0.5 bg-primary transition-all duration-300"
          style={{ left: indicatorStyle.left, width: indicatorStyle.width }}
        />
      </div>
    </div>
  );
}
