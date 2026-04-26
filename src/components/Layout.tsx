import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import {
  BarChart3,
  BookOpen,
  Brain,
  ChevronRight,
  Database,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { DASHBOARD_PATH } from "@/const";
import { getInitials } from "@/lib/demo-auth";

type NavItem = {
  path: string;
  label: string;
  icon: typeof Brain;
  exact?: boolean;
  public?: boolean;
};

type NavButtonVariant = "header" | "sidebar";

const PUBLIC_NAV_ITEMS: NavItem[] = [
  { path: "/", label: "Home", icon: Globe, exact: true, public: true },
  { path: "/skills", label: "Skills", icon: Brain, public: false },
  { path: "/risk", label: "Risk", icon: Shield, public: false },
  { path: "/opportunities", label: "Opportunities", icon: Sparkles, public: false },
  { path: "/api-docs", label: "API Docs", icon: BookOpen, public: true },
];

const AUTH_NAV_ITEMS: NavItem[] = [
  { path: DASHBOARD_PATH, label: "Dashboard", icon: LayoutDashboard, exact: true, public: false },
  { path: "/skills", label: "Skills", icon: Brain, public: false },
  { path: "/risk", label: "Risk", icon: Shield, public: false },
  { path: "/opportunities", label: "Opportunities", icon: Sparkles, public: false },
  { path: "/api-docs", label: "API Docs", icon: BookOpen, public: true },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard, public: false },
  { path: "/policymaker", label: "Analytics", icon: BarChart3, public: false },
  { path: "/data-upload", label: "Data", icon: Database, public: false },
  { path: "/config", label: "Config", icon: Settings, public: false },
];

function NavLinkButton({
  item,
  isActive,
  onNavigate,
  variant = "header",
}: {
  item: NavItem;
  isActive: boolean;
  onNavigate?: () => void;
  variant?: NavButtonVariant;
}) {
  const Icon = item.icon;
  const isSidebarVariant = variant === "sidebar";

  return (
    <Button
      asChild
      variant={isActive ? "secondary" : "ghost"}
      size={isSidebarVariant ? "default" : "sm"}
      onClick={onNavigate}
      className={`transition-all ${
        isSidebarVariant
          ? `w-full justify-start gap-3 rounded-xl px-4 py-3 text-sm ${
              isActive
                ? "border border-indigo-200 bg-indigo-50 text-indigo-700 shadow-sm hover:bg-indigo-100"
                : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
            }`
          : `justify-start gap-2.5 ${
              isActive
                ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`
      }`}
    >
      <Link to={item.path} aria-current={isActive ? "page" : undefined}>
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
        {isActive ? <ChevronRight className="ml-auto h-4 w-4" /> : null}
      </Link>
    </Button>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, logout, isLoading } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const isAdmin = user?.role === "admin";
  const isAuthPage = location.pathname === "/login" || location.pathname === "/signup";

  const navItems = useMemo(() => {
    const items = isAuthenticated ? [...AUTH_NAV_ITEMS] : [...PUBLIC_NAV_ITEMS];
    if (isAdmin) {
      items.push(...ADMIN_NAV_ITEMS);
    }
    return items;
  }, [isAdmin, isAuthenticated]);

  const visibleNavItems = navItems.filter((item) => item.public || isAuthenticated);

  const isActive = (path: string, exact = false) => {
    if (exact) {
      return location.pathname === path;
    }

    if (path === "/") {
      return location.pathname === "/";
    }

    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const mainContent = (
    <main
      className={
        isAuthenticated
          ? "flex-1 min-w-0 px-4 py-8 sm:px-6 lg:px-8"
          : "mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
      }
    >
      {children}
    </main>
  );

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      {isOffline ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-amber-800">
            <WifiOff className="h-3 w-3" />
            <span>You are offline. Some features may be limited.</span>
          </div>
        </div>
      ) : null}

      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={isAuthenticated ? DASHBOARD_PATH : "/"}
              className="flex items-center gap-3 rounded-xl pr-2 transition-transform hover:-translate-y-[1px]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-700 to-indigo-500 shadow-sm shadow-indigo-300/50">
                <Brain className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-lg font-bold tracking-tight text-slate-900">UNMAPPED</span>
                  <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-700 sm:inline-flex">
                    Challenge 05
                  </span>
                </div>
                <p className="hidden text-xs text-slate-500 md:block">Skills-to-opportunity intelligence</p>
              </div>
            </Link>
          </div>

          {!isAuthenticated ? (
            <nav className="hidden items-center gap-1 lg:flex">
              {visibleNavItems.map((item) => (
                <NavLinkButton key={item.path} item={item} isActive={isActive(item.path, item.exact)} />
              ))}
            </nav>
          ) : (
            <div className="hidden lg:block text-sm text-slate-500">Use the sidebar to navigate</div>
          )}

          <div className="flex items-center gap-2">
            {isLoading && !isAuthPage ? (
              <Button size="sm" variant="outline" disabled className="bg-white/90 text-slate-500">
                Checking session...
              </Button>
            ) : isAuthenticated ? (
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 shadow-sm sm:flex">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="h-7 w-7 rounded-full" />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                      {getInitials(user?.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="max-w-32 truncate text-sm font-semibold text-slate-800">{user?.name || "User"}</p>
                    <p className="text-[11px] text-slate-500 capitalize">{user?.role || "member"}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={logout}
                  className="text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="ghost">
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/signup">Sign Up</Link>
                </Button>
              </div>
            )}

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="text-slate-600">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 border-slate-200 bg-white/95 backdrop-blur-xl">
                <div className="mt-4 flex items-center justify-between px-1">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-600">Menu</p>
                    <p className="text-xs text-slate-500">Navigate quickly</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="text-slate-500">
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="mt-6 space-y-1">
                  {visibleNavItems.map((item) => (
                    <NavLinkButton
                      key={item.path}
                      item={item}
                      isActive={isActive(item.path, item.exact)}
                      onNavigate={() => setMobileOpen(false)}
                      variant="sidebar"
                    />
                  ))}
                </div>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                  {isAuthenticated ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        {user?.avatar ? (
                          <img src={user.avatar} alt="" className="h-10 w-10 rounded-full" />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                            {getInitials(user?.name)}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{user?.name || "User"}</p>
                          <p className="text-xs text-slate-500 capitalize">{user?.role || "member"}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full justify-start gap-2 text-slate-700"
                        onClick={() => {
                          logout();
                          setMobileOpen(false);
                        }}
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-slate-600">Sign in to access skills, risk, and opportunities.</p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button asChild variant="outline" className="w-full bg-white/90">
                          <Link to="/login" onClick={() => setMobileOpen(false)}>
                            Sign In
                          </Link>
                        </Button>
                        <Button asChild className="w-full">
                          <Link to="/signup" onClick={() => setMobileOpen(false)}>
                            Sign Up
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {isAuthenticated ? (
        <div className="flex flex-1 min-h-0">
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-72 shrink-0 border-r border-slate-200/70 bg-white/80 backdrop-blur-xl md:flex">
            <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-4 py-6">
              <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-indigo-50/70 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="h-11 w-11 rounded-full" />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                      {getInitials(user?.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{user?.name || "User"}</p>
                    <p className="text-xs capitalize text-slate-500">{user?.role || "member"}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-600">
                  Your account lands on the dashboard by default. Use the shortcuts below to move through the workspace.
                </p>
              </div>

              <div className="space-y-1">
                <p className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
                <nav className="space-y-1">
                  {visibleNavItems.map((item) => (
                    <NavLinkButton
                      key={item.path}
                      item={item}
                      isActive={isActive(item.path, item.exact)}
                      variant="sidebar"
                    />
                  ))}
                </nav>
              </div>

              <div className="mt-auto rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2 text-slate-700"
                  onClick={logout}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </div>
          </aside>

          {mainContent}
        </div>
      ) : (
        mainContent
      )}

      <footer className="border-t border-slate-200/70 bg-white/75 py-6 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-indigo-700" />
            <span className="text-sm font-semibold text-slate-700">UNMAPPED</span>
            <span className="text-sm text-slate-400">| World Bank Youth Summit</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">MIT Club of Northern California</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-400">MIT Club of Germany</span>
          </div>
          <p className="text-xs text-slate-400">Closing the distance between real skills and economic opportunity</p>
        </div>
      </footer>
    </div>
  );
}
