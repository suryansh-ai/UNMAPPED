import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Brain, Loader2, Mail, Zap, Globe, Lock } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DASHBOARD_PATH } from "@/const";
import { trpc } from "@/providers/trpc";
import { clearDemoAuthUser, createPreciseDemoAuthUser, setDemoAuthUser } from "@/lib/demo-auth";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}


export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => localStorage.getItem("remembered-email") ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; form?: string }>({});
  const loginMutation = trpc.auth.login.useMutation();
  const googleLoginMutation = trpc.auth.googleLogin.useMutation();

  const googleClientConfigured = useMemo(() => {
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "";
    return clientId.trim().length > 0;
  }, []);

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md border-slate-200/90 bg-white/95 shadow-[0_26px_60px_-36px_rgba(79,70,229,0.35)]">
        <CardHeader className="space-y-3">
          <div className="inline-flex w-fit items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Welcome to UNMAPPED
          </div>
          <CardTitle className="text-3xl text-slate-900">Sign In</CardTitle>
          <CardDescription>
            Sign in with email/password or Google. Demo mode is also available.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const trimmedEmail = email.trim();
              if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
                setErrors({ email: "Please enter a valid email" });
                return;
              }
              if (!password) {
                setErrors({ form: "Please enter your password." });
                return;
              }

              try {
                setErrors({});
                clearDemoAuthUser();
                await loginMutation.mutateAsync({ email: trimmedEmail, password });
                localStorage.setItem("remembered-email", trimmedEmail);
                navigate(DASHBOARD_PATH);
              } catch (error) {
                const message = error instanceof Error ? error.message : "Failed to sign in. Please try again.";
                setErrors({ form: message });
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  className="pl-10"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (errors.form) {
                      setErrors((prev) => ({ ...prev, form: undefined }));
                    }
                  }}
                  aria-invalid={!!errors.email}
                />
              </div>
              {errors.email ? <p className="text-xs text-red-600">{errors.email}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Your password"
                  className="pl-10"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.form) {
                      setErrors((prev) => ({ ...prev, form: undefined }));
                    }
                  }}
                />
              </div>
            </div>

            {errors.form ? <p className="text-sm text-red-600">{errors.form}</p> : null}

            <Button
              className="w-full bg-cyan-700 hover:bg-cyan-800"
              size="lg"
              type="submit"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Sign In
                </>
              )}
            </Button>
          </form>

          <div className="space-y-3">
            {googleClientConfigured ? (
              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={async (credentialResponse) => {
                    const idToken = credentialResponse.credential;
                    if (!idToken) {
                      setErrors({ form: "Google sign-in failed (missing token)." });
                      return;
                    }
                    try {
                      setErrors({});
                      clearDemoAuthUser();
                      await googleLoginMutation.mutateAsync({ idToken });
                      navigate(DASHBOARD_PATH);
                    } catch (error) {
                      const message =
                        error instanceof Error ? error.message : "Google sign-in failed. Please try again.";
                      setErrors({ form: message });
                    }
                  }}
                  onError={() => setErrors({ form: "Google sign-in failed. Please try again." })}
                  useOneTap
                />
              </div>
            ) : (
              <Button className="w-full" variant="outline" size="lg" disabled>
                Continue with Google (not configured)
              </Button>
            )}

            <p className="text-sm text-slate-600 text-center">
              New here?{" "}
              <Link to="/signup" className="text-indigo-700 hover:underline">
                Create an account
              </Link>
            </p>
          </div>

          <div className="text-center">
            <p className="text-sm text-slate-500">
              By continuing, you agree to our{" "}
              <a
                href="https://docs.unmapped.dev/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-700 hover:underline"
              >
                Terms of Service
              </a>
              {" "}and{" "}
              <a
                href="https://docs.unmapped.dev/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-700 hover:underline"
              >
                Privacy Policy
              </a>
              .
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-500">Demo Mode</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3">
              <Brain className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700" />
              <div className="text-sm text-indigo-900">
                <p className="mb-1 font-semibold">Try the Platform</p>
                <p className="text-indigo-700">
                  Explore skills extraction, AI risk assessment, and opportunity matching with real data from ILO, World Bank, and Frey & Osborne research.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">Admin demo</p>
                  <p className="text-xs text-slate-500">Amina Patel</p>
                  <p className="text-xs text-slate-500">amina.patel@unmapped.demo</p>
                </div>
                <Button
                  className="mt-3 w-full"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    clearDemoAuthUser();
                    setDemoAuthUser(createPreciseDemoAuthUser("admin"));
                    navigate(DASHBOARD_PATH);
                  }}
                  disabled={loginMutation.isPending}
                >
                  <Globe className="mr-2 h-4 w-4" />
                  Use admin demo
                </Button>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">Normal user demo</p>
                  <p className="text-xs text-slate-500">Jordan Kim</p>
                  <p className="text-xs text-slate-500">jordan.kim@unmapped.demo</p>
                </div>
                <Button
                  className="mt-3 w-full"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    clearDemoAuthUser();
                    setDemoAuthUser(createPreciseDemoAuthUser("user"));
                    navigate(DASHBOARD_PATH);
                  }}
                  disabled={loginMutation.isPending}
                >
                  <Globe className="mr-2 h-4 w-4" />
                  Use normal user demo
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
