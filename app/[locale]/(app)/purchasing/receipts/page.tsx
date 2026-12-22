import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Button } from "@/frontend/components/ui/button";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listReceipts } from "@/backend/queries/purchasing";
import { ReceiptsTable } from "./receipts-table";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/receipts">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchaseReceipts" });
  return { title: t("goodsReceipts") };
}

export default async function ReceiptsPage({ params, searchParams }: PageProps<"/[locale]/purchasing/receipts">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchaseReceipts");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "purchasing.view")) return <AccessDenied permission="purchasing.view" />;
  const sp = await searchParams;
  const type = sp.type === "direct" || sp.type === "credit" ? sp.type : undefined;
  const rows = await listReceipts(ctx, { branchId: ctx.branchId, type });
  return (
    <>
      <PageHeader
        title={t("goodsReceipts")}
        description={t("goodsHelp")}
        actions={
          <div className="flex gap-2">
            {hasPermission(ctx, ctx.branchId, "purchasing.direct") && <Button asChild variant="outline"><Link href="/purchasing/receipts/new?type=direct">{t("quickPurchase")}</Link></Button>}
            {hasPermission(ctx, ctx.branchId, "purchasing.receive") && <Button asChild><Link href="/purchasing/receipts/new?type=credit"><Plus /> {t("newReceipt")}</Link></Button>}
          </div>
        }
      />
      <ReceiptsTable rows={rows} type={type} />
    </>
  );
}
