"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/Icons";

// Mobile bottom navigation (hidden on desktop via globals.css).
// Icon + small label; aria-label/title carry the full name.
const ITEMS: { href: string; label: string; aria: string; icon: IconName }[] = [
  { href: "/feed", label: "Feed", aria: "Feed", icon: "feed" },
  { href: "/alerts", label: "Alerts", aria: "Alerts", icon: "bell" },
  { href: "/pets/new", label: "Add", aria: "Add pet", icon: "plus" },
  { href: "/my-pets", label: "My pets", aria: "My pets", icon: "paw" },
];

export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="mobile-nav" aria-label="Primary">
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={pathname === item.href ? "active" : undefined}
          aria-current={pathname === item.href ? "page" : undefined}
          aria-label={item.aria}
          title={item.aria}
        >
          <Icon name={item.icon} size={23} />
          <span className="nav-label">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
