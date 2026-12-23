"use client";

import { useTranslations } from "next-intl";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createBranchAction, setBranchActiveAction, updateBranchAction } from "@/app/[locale]/(app)/settings/actions";
import { Field } from "@/frontend/components/shared/field";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Switch } from "@/frontend/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { Textarea } from "@/frontend/components/ui/textarea";
import type { BranchRow } from "@/backend/queries/settings";
import { branchInput } from "@/lib/validators/settings";

type FormIn = z.input<typeof branchInput>;
type FormOut = z.output<typeof branchInput>;

export function BranchesManager({ branches }: { branches: BranchRow[] }) {
  const t = useTranslations("Settings");
  const [editing, setEditing] = useState<BranchRow | "new" | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus /> {t("newBranch")}
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("code")}</TableHead>
              <TableHead>{t("name")}</TableHead>
              <TableHead>{t("phone")}</TableHead>
              <TableHead>{t("tax")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">{b.code}</TableCell>
                <TableCell>{b.name}</TableCell>
                <TableCell>{b.phone ?? "—"}</TableCell>
                <TableCell>
                  {Number(b.taxRate) > 0 ? t(b.taxInclusive ? "taxInclusive" : "taxExclusive", { rate: Number(b.taxRate) }) : t("off")}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={b.isActive}
                      disabled={pending}
                      aria-label={b.isActive ? t("deactivateBranch") : t("activateBranch")}
                      onCheckedChange={(on) =>
                        startTransition(async () => {
                          const r = await setBranchActiveAction(b.id, on);
                          if (r.ok) toast.success(on ? t("branchActivated") : t("branchDeactivated"));
                          else toast.error(r.error);
                        })
                      }
                    />
                    <Badge variant={b.isActive ? "secondary" : "outline"}>{b.isActive ? t("active") : t("inactive")}</Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" aria-label={t("edit", { name: b.name })} onClick={() => setEditing(b)}>
                    <Pencil />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {editing && (
        <BranchDialog branch={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function BranchDialog({ branch, onClose }: { branch: BranchRow | null; onClose: () => void }) {
  const t = useTranslations("Settings");
  const common = useTranslations("Common");
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(branchInput),
    defaultValues: {
      code: branch?.code ?? "",
      name: branch?.name ?? "",
      address: branch?.address ?? "",
      phone: branch?.phone ?? "",
      receiptHeader: branch?.receiptHeader ?? "",
      receiptFooter: branch?.receiptFooter ?? "",
      taxRate: branch ? String(Number(branch.taxRate)) : "0",
      taxInclusive: branch?.taxInclusive ?? true,
    },
  });
  const errors = form.formState.errors;

  async function onSubmit(values: FormOut) {
    const r = branch ? await updateBranchAction(branch.id, values) : await createBranchAction(values);
    if (r.ok) {
      toast.success(branch ? t("branchSaved") : t("branchCreated"));
      onClose();
    } else toast.error(r.error);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{branch ? t("edit", { name: branch.name }) : t("newBranch")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
          <div className="grid grid-cols-3 gap-3">
            <Field label={t("code")} error={errors.code && t("branchCodeFormat")}>
              <Input {...form.register("code")} placeholder="B2" />
            </Field>
            <div className="col-span-2">
              <Field label={t("name")} error={errors.name && t("branchNameFormat")}>
                <Input {...form.register("name")} placeholder={t("branchExample")} />
              </Field>
            </div>
          </div>
          <Field label={t("address")}>
            <Input {...form.register("address")} />
          </Field>
          <Field label={t("phone")}>
            <Input {...form.register("phone")} />
          </Field>
          <div className="grid grid-cols-2 items-end gap-3">
            <Field label={t("taxRate")} error={errors.taxRate && t("taxFormat")}>
              <Input {...form.register("taxRate")} inputMode="decimal" />
            </Field>
            <Controller
              control={form.control}
              name="taxInclusive"
              render={({ field }) => (
                <label className="flex h-9 items-center gap-2 text-sm">
                  <Switch checked={field.value ?? true} onCheckedChange={field.onChange} />
                  {t("taxIncluded")}
                </label>
              )}
            />
          </div>
          <Field label={t("receiptHeader")}>
            <Textarea rows={2} {...form.register("receiptHeader")} />
          </Field>
          <Field label={t("receiptFooter")}>
            <Textarea rows={2} {...form.register("receiptFooter")} placeholder={t("receiptExample")} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{common("cancel")}</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>{common("save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
