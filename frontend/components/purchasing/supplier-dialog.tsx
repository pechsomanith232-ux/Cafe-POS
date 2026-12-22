"use client";

import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createSupplierAction, updateSupplierAction } from "@/app/[locale]/(app)/purchasing/actions";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { supplierInput } from "@/lib/validators/purchasing";

type In = z.input<typeof supplierInput>;
type Out = z.output<typeof supplierInput>;
export type SupplierFormValue = { id: string; isActive: boolean } & In;

export function SupplierDialog({ supplier, onClose }: { supplier: SupplierFormValue | null; onClose: () => void }) {
  const t = useTranslations("PurchaseSuppliers");
  const common = useTranslations("Common");
  const router = useRouter();
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(supplierInput),
    defaultValues: supplier ?? { name: "", contactName: "", phone: "", email: "", address: "", paymentTermsDays: 0, note: "" },
  });
  const e = form.formState.errors;
  async function onSubmit(values: Out) {
    const r = supplier ? await updateSupplierAction(supplier.id, { ...values, isActive: supplier.isActive }) : await createSupplierAction(values);
    if (!r.ok) return void toast.error(r.error);
    toast.success(supplier ? t("saved") : t("added"));
    onClose();
    router.refresh();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{supplier ? t("editName", { name: supplier.name }) : common("newSupplier")}</DialogTitle></DialogHeader>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
          <Field label={t("name")} error={e.name && t("invalidName")}><Input {...form.register("name")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("contactPerson")} error={e.contactName && t("maxChars", { max: 100 })}><Input {...form.register("contactName")} /></Field>
            <Field label={t("phone")} error={e.phone && t("maxChars", { max: 40 })}><Input {...form.register("phone")} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("email")} error={e.email && t("invalidEmail")}><Input type="email" {...form.register("email")} /></Field>
            <Field label={t("paymentTerms")} error={e.paymentTermsDays && t("invalidTerms")}><Input inputMode="numeric" {...form.register("paymentTermsDays")} /></Field>
          </div>
          <Field label={t("address")} error={e.address && t("maxChars", { max: 300 })}><Input {...form.register("address")} /></Field>
          <Field label={t("note")} error={e.note && t("maxChars", { max: 500 })}><Textarea rows={2} {...form.register("note")} /></Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{common("cancel")}</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>{common("save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
