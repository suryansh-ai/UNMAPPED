import { TRPCError } from "@trpc/server";

export type ProviderErrorMeta = {
  provider: string;
  url?: string;
  status?: number;
};

export function providerError(message: string, meta: ProviderErrorMeta) {
  return new TRPCError({
    code: "BAD_GATEWAY",
    message,
    cause: meta,
  });
}

export function badRequest(message: string) {
  return new TRPCError({ code: "BAD_REQUEST", message });
}

