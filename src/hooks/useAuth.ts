import { trpc } from "@/providers/trpc";
import {
  DEMO_AUTH_CHANGED_EVENT,
  clearDemoAuthUser,
  getDemoAuthUser,
} from "@/lib/demo-auth";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { LOGIN_PATH } from "@/const";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export function useAuth(options?: UseAuthOptions) {
  const { redirectOnUnauthenticated = false, redirectPath = LOGIN_PATH } =
    options ?? {};

  const navigate = useNavigate();
  const [demoUser, setDemoUser] = useState(() => getDemoAuthUser());

  const utils = trpc.useUtils();

  const {
    data: user,
    isLoading,
    error,
    refetch,
  } = trpc.auth.me.useQuery(undefined, {
    staleTime: 1000 * 60 * 5,
    retry: false,
    enabled: !demoUser,
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      navigate(redirectPath);
    },
    retry: false,
    onError: () => {
      // Ignore logout errors in demo mode or when the session has already expired.
    },
  });

  const logout = useCallback(() => {
    if (demoUser) {
      clearDemoAuthUser();
      setDemoUser(null);
      navigate(redirectPath);
      return;
    }

    logoutMutation.mutate();
  }, [demoUser, logoutMutation, navigate, redirectPath]);

  useEffect(() => {
    const syncDemoAuth = () => {
      setDemoUser(getDemoAuthUser());
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === "demo-auth-user") {
        syncDemoAuth();
      }
    };

    window.addEventListener(DEMO_AUTH_CHANGED_EVENT, syncDemoAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(DEMO_AUTH_CHANGED_EVENT, syncDemoAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const resolvedUser = demoUser ?? user ?? null;

  useEffect(() => {
    if (redirectOnUnauthenticated && !isLoading && !resolvedUser) {
      const currentPath = window.location.pathname;
      if (currentPath !== redirectPath) {
        navigate(redirectPath);
      }
    }
  }, [redirectOnUnauthenticated, isLoading, resolvedUser, navigate, redirectPath]);

  return useMemo(
    () => ({
      user: resolvedUser,
      isAuthenticated: !!resolvedUser,
      isDemo: !!demoUser,
      isLoading: isLoading || logoutMutation.isPending,
      error,
      logout,
      refresh: refetch,
    }),
    [resolvedUser, demoUser, isLoading, logoutMutation.isPending, error, logout, refetch],
  );
}
