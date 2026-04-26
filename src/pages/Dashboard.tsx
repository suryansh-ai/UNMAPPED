import { Link } from "react-router";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Brain,
  Database,
  LayoutDashboard,
  Settings,
  Shield,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LOGIN_PATH } from "@/const";
import { useAuth } from "@/hooks/useAuth";

const USER_ACTIONS = [
  {
    title: "Complete your skills profile",
    description: "Build your profile to unlock risk analysis and opportunity matching.",
    href: "/skills",
    icon: Brain,
  },
  {
    title: "View your profile",
    description: "Review extracted skills, experience, and profile history.",
    href: "/profile",
    icon: Users,
  },
  {
    title: "Check risk assessment",
    description: "See your automation risk and resilience indicators.",
    href: "/risk",
    icon: Shield,
  },
  {
    title: "Explore opportunities",
    description: "Browse matched opportunities based on your profile.",
    href: "/opportunities",
    icon: Briefcase,
  },
];

const ADMIN_ACTIONS = [
  {
    title: "Open admin dashboard",
    description: "Review system metrics, datasets, and platform health.",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "View policymaker analytics",
    description: "Inspect aggregate labor market signals and trends.",
    href: "/policymaker",
    icon: BarChart3,
  },
  {
    title: "Manage datasets",
    description: "Upload and validate platform datasets.",
    href: "/data-upload",
    icon: Database,
  },
  {
    title: "Review configuration",
    description: "Adjust platform settings and integration options.",
    href: "/config",
    icon: Settings,
  },
  {
    title: "Read API docs",
    description: "Inspect platform endpoints and integration details.",
    href: "/api-docs",
    icon: BookOpen,
  },
];

export default function Dashboard() {
  const { user, isAuthenticated, isLoading, isDemo, logout } = useAuth({
    redirectOnUnauthenticated: true,
    redirectPath: LOGIN_PATH,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        Loading dashboard...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const isAdmin = user.role === "admin";
  const actions = isAdmin ? ADMIN_ACTIONS : USER_ACTIONS;
  const primaryAction = actions[0];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Card className="border-slate-200 bg-gradient-to-br from-white to-indigo-50/60 shadow-sm">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5" />
              Dashboard
            </Badge>
            <Badge variant="outline" className="capitalize">
              {user.role}
            </Badge>
            {isDemo ? <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Demo mode</Badge> : null}
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <CardTitle className="text-3xl text-slate-900">Welcome back, {user.name || "User"}.</CardTitle>
              <CardDescription className="max-w-2xl text-base">
                Your account now lands on the dashboard by default. Use the shortcuts below to continue where you left off.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="gap-2">
                <Link to={primaryAction.href}>
                  {primaryAction.title}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" onClick={logout}>
                Sign out
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Card key={action.href} className="border-slate-200 transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{action.title}</CardTitle>
                    <CardDescription>{action.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="gap-2">
                  <Link to={action.href}>
                    Open
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg">Next steps</CardTitle>
          <CardDescription>
            {isAdmin
              ? "Use the admin and policymaker tools to review platform data and trends."
              : "Complete your profile to unlock your full skills, risk, and opportunity workflow."}
          </CardDescription>
        </CardHeader>
      </Card>

      {!isDemo ? null : (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg">Demo session</CardTitle>
            <CardDescription>
              You are using a demo account. Switching to a real account will keep the same dashboard landing page.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
