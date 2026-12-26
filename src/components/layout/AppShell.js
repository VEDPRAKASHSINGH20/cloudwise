"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, BookOpen, Bookmark, Cloud, Code2, FilePlus2, GitCompare, IndianRupee, LayoutDashboard, Lightbulb, Menu, X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workload", label: "New Workload", icon: FilePlus2 },
  { href: "/recommendations", label: "Recommendations", icon: Lightbulb },
  { href: "/costs", label: "Cost Analysis", icon: IndianRupee },
  { href: "/simulator", label: "Auto Scaling Simulator", icon: Activity },
  { href: "/scenarios", label: "Saved Scenarios", icon: Bookmark },
  { href: "/compare", label: "Compare Scenarios", icon: GitCompare },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
  { href: "/api-docs", label: "API Documentation", icon: Code2 },
];

function NavLinks({ onNavigate }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
              isActive ? "bg-blue-50 font-medium text-blue-800" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Icon size={18} /> {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 px-3 py-2 text-lg font-semibold text-slate-900">
      <Cloud className="text-blue-700" size={22} /> CloudWise
    </Link>
  );
}

export default function AppShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Sidebar for laptops */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 print:hidden border-r border-slate-200 bg-white p-3 lg:block">
        <Brand />
        <div className="mt-4">
          <NavLinks />
        </div>
      </aside>

      {/* Top bar and drawer for phones */}
      <header className="sticky top-0 z-30 print:hidden flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 lg:hidden">
        <Brand />
        <button className="btn-secondary px-2" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={20} />
        </button>
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white p-3">
            <div className="flex items-center justify-between">
              <Brand />
              <button className="btn-secondary px-2" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <X size={20} />
              </button>
            </div>
            <div className="mt-4">
              <NavLinks onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <main className="px-4 py-6 lg:ml-64 lg:px-8 print:ml-0 print:p-0">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
