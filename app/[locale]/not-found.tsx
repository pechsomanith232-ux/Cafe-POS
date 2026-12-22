import { useTranslations } from "next-intl";
import { FileQuestion } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/frontend/components/ui/button";

export default function NotFound() {
  const common = useTranslations("Common");
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <FileQuestion className="size-10 text-muted-foreground" />
      <h1 className="text-lg font-semibold">{common("notFound")}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">{common("notFoundHelp")}</p>
      <Button asChild><Link href="/">{common("home")}</Link></Button>
    </div>
  );
}
