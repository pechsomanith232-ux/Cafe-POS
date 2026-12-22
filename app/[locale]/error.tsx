"use client";

import { useLocale, useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/frontend/components/ui/button";

/** Route error boundary: an unexpected error in a page shows this instead of a blank screen. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const common = useTranslations("Common");
  const locale = useLocale();
  useEffect(() => {
    console.error(error);
  }, [error]);
  // Server errors arrive without details; the digest matches the server log line.
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <TriangleAlert className="size-10 text-muted-foreground" />
      <h1 className="text-lg font-semibold">{common("error")}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        {common("errorHelp")}
        {digest && <span className="block">{common("errorCode", { code: digest })}</span>}
      </p>
      <div className="flex gap-2">
        <Button onClick={() => retry()}>{common("retry")}</Button>
        {/* A full page load on purpose: it also clears whatever client state broke. */}
        <Button variant="outline" asChild><a href={`/${locale}`}>{common("home")}</a></Button>
      </div>
    </div>
  );
}
