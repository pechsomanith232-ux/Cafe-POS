import type { PermissionKey } from "./permissions-catalog";

/** Report library entries (names and descriptions live in messages under ReportsLibrary.items.<key>). */
export type ReportGroupKey = "sales" | "profit" | "inventory" | "purchasing" | "customers" | "audit";
export type ReportKey =
  | "sales" | "salesByItem" | "payments" | "staff" | "shifts" | "voidRefund"
  | "profit" | "branches"
  | "stockValuation" | "movements" | "reorder" | "waste" | "usage"
  | "apAging" | "supplierStatement" | "directPurchases"
  | "arAging" | "customerStatement"
  | "audit";
export type ReportEntry = { key: ReportKey; href: string; perm: PermissionKey };

export const REPORT_GROUPS: { key: ReportGroupKey; items: ReportEntry[] }[] = [
  { key: "sales", items: [
    { key: "sales", href: "/reports/sales", perm: "reports.sales" },
    { key: "salesByItem", href: "/reports/sales-by-item", perm: "reports.sales" },
    { key: "payments", href: "/reports/payments", perm: "reports.sales" },
    { key: "staff", href: "/reports/staff", perm: "reports.sales" },
    { key: "shifts", href: "/reports/shifts", perm: "reports.sales" },
    { key: "voidRefund", href: "/reports/void-refund", perm: "reports.sales" },
  ] },
  { key: "profit", items: [
    { key: "profit", href: "/reports/profit", perm: "reports.profit" },
    { key: "branches", href: "/reports/branches", perm: "reports.all_branches" },
  ] },
  { key: "inventory", items: [
    { key: "stockValuation", href: "/reports/stock-valuation", perm: "reports.inventory" },
    { key: "movements", href: "/inventory/movements", perm: "inventory.view" },
    { key: "reorder", href: "/reports/reorder", perm: "reports.inventory" },
    { key: "waste", href: "/reports/waste", perm: "reports.inventory" },
    { key: "usage", href: "/reports/usage", perm: "reports.inventory" },
  ] },
  { key: "purchasing", items: [
    { key: "apAging", href: "/reports/ap-aging", perm: "reports.ap" },
    { key: "supplierStatement", href: "/reports/supplier-statement", perm: "reports.ap" },
    { key: "directPurchases", href: "/reports/direct-purchases", perm: "reports.ap" },
  ] },
  { key: "customers", items: [
    { key: "arAging", href: "/customers/aging", perm: "reports.ar" },
    { key: "customerStatement", href: "/reports/customer-statement", perm: "reports.ar" },
  ] },
  { key: "audit", items: [
    { key: "audit", href: "/audit", perm: "audit.view" },
  ] },
];

/** Entries outside /reports open their own page instead of the library's right-hand pane. */
export const isLibraryReport = (href: string) => href.startsWith("/reports/");
