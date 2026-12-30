"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { PageLoader } from "@/components/ui/spinner";
import { nextPathFromLocation } from "@/lib/safe-redirect";
import { useAuth } from "./auth-provider";

/** Renders children only for signed-in users; everyone else is sent to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  if (status !== "authenticated") return <PageLoader />;
  return children;
}

/** Login/register pages: signed-in users are sent on to where they were going. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(nextPathFromLocation());
  }, [status, router]);

  if (status !== "unauthenticated") {
    return (
      <div className="grid min-h-dvh place-items-center">
        <PageLoader />
      </div>
    );
  }
  return children;
}
