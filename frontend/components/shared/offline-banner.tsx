"use client";

import { useTranslations } from "next-intl";
import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Warns when the device loses its connection. Offline selling is out of scope (plan §11). */
export function OfflineBanner() {
  const common = useTranslations("Common");
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div role="alert" className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-sm font-medium text-white print:hidden">
      <WifiOff className="size-4" />
      {common("offline")}
    </div>
  );
}
