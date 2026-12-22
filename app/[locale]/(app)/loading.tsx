import { useTranslations } from "next-intl";
import { Skeleton } from "@/frontend/components/ui/skeleton";

/** Shown while a back-office page loads (first load and every navigation). */
export default function Loading() {
  const common = useTranslations("Common");
  return (
    <div className="space-y-4" aria-busy="true" aria-label={common("loading")}>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
