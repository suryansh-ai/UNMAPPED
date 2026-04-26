import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Loader2, Lock, Mail, User } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DASHBOARD_PATH } from "@/const";
import { trpc } from "@/providers/trpc";
import { clearDemoAuthUser } from "@/lib/demo-auth";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => localStorage.getItem("remembered-email") ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});

  const signupMutation = trpc.auth.signup.useMutation();
  const googleLoginMutation = trpc.auth.googleLogin.useMutation();

  const googleClientConfigured = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "").trim().length > 0;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    const nextErrors: typeof errors = {};
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) nextErrors.email = "Please enter a valid email";
    if (password.length < 8) nextErrors.password = "Password must be at least 8 characters";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      setErrors({});
      clearDemoAuthUser();

      await signupMutation.mutateAsync({
        email: trimmedEmail,
        password,
        ...(trimmedName ? { name: trimmedName } : {}),
      });

      localStorage.setItem("remembered-email", trimmedEmail);
      navigate(DASHBOARD_PATH);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to sign up. Please try again.";
      setErrors({ form: message });
    }
  }

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md border-slate-200/90 bg-white/95 shadow-[0_26px_60px_-36px_rgba(79,70,229,0.35)]">
        <CardHeader className="space-y-3">
          <div className="inline-flex w-fit items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Create your account
          </div>
          <CardTitle className="text-3xl text-slate-900">Sign Up</CardTitle>
          <CardDescription>Use email/password to create an account.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="name">Name (optional)</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder="John Doe"
                  className="pl-10"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    if (errors.form) setErrors((prev) => ({ ...prev, form: undefined }));
                  }}
                />
              </div>
              {errors.name ? <p className="text-xs text-red-600">{errors.name}</p> : null}
            </div>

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
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    if (errors.form) setErrors((prev) => ({ ...prev, form: undefined }));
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
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="pl-10"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                    if (errors.form) setErrors((prev) => ({ ...prev, form: undefined }));
                  }}
                  aria-invalid={!!errors.password}
                />
              </div>
              {errors.password ? <p className="text-xs text-red-600">{errors.password}</p> : null}
            </div>

            {errors.form ? <p className="text-sm text-red-600">{errors.form}</p> : null}

            <Button className="w-full bg-cyan-700 hover:bg-cyan-800" size="lg" type="submit" disabled={signupMutation.isPending}>
              {signupMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create account"
              )}
            </Button>
          </form>

          <div className="space-y-3">
            {googleClientConfigured ? (
              <div className="flex justify-center">
                <GoogleLogin
                  text="signup_with"
                  onSuccess={async (credentialResponse) => {
                    const idToken = credentialResponse.credential;
                    if (!idToken) {
                      setErrors({ form: "Google sign-up failed (missing token)." });
                      return;
                    }
                    try {
                      setErrors({});
                      clearDemoAuthUser();
                      await googleLoginMutation.mutateAsync({ idToken });
                      navigate(DASHBOARD_PATH);
                    } catch (error) {
                      const message =
                        error instanceof Error ? error.message : "Google sign-up failed. Please try again.";
                      setErrors({ form: message });
                    }
                  }}
                  onError={() => setErrors({ form: "Google sign-up failed. Please try again." })}
                />
              </div>
            ) : (
              <Button className="w-full" variant="outline" size="lg" disabled>
                Continue with Google (not configured)
              </Button>
            )}
          </div>

          <p className="text-sm text-slate-600 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-indigo-700 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
