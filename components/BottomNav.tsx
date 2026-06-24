"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "גלריה", icon: "▦" },
  { href: "/my-courses", label: "הקורסים שלי", icon: "◈" },
  { href: "/stats", label: "סטטיסטיקות", icon: "↗" },
  { href: "/profile", label: "פרופיל", icon: "●" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-3 border-brutal-black bg-white">
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {ITEMS.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-1 py-2 text-xs font-black transition-colors ${
                isActive ? "bg-brutal-red text-white" : "text-brutal-black"
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
