import { useTranslations } from "next-intl";
import { ShieldAlert } from "lucide-react";

/** Shown when someone opens a page their role doesn't allow (the server always re-checks). */
export function AccessDenied({ permission }: { permission?: string }) {
  const common = useTranslations("Common");
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <ShieldAlert className="size-10 text-muted-foreground" />
      <h1 className="text-lg font-semibold">{common("denied")}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        {common("deniedHelp")}
        {permission && <span className="block">{common("permission", { permission })}</span>}
      </p>
    </div>
  );
}
