"use client";

import { useTranslations } from "next-intl";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, Download, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { downloadCsv, toCsv, type CsvColumn } from "@/lib/csv";

/**
 * Back-office list table (plan §6): search, sortable headers, paging and CSV
 * export. Columns follow the shadcn data-table pattern (TanStack Table v8).
 */
export function DataTable<T>({
  columns,
  data,
  searchPlaceholder,
  csv,
  toolbar,
  emptyText,
  pageSize = 50,
}: {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  searchPlaceholder?: string;
  csv?: { filename: string; columns: CsvColumn<T>[] };
  toolbar?: React.ReactNode;
  emptyText?: string;
  pageSize?: number;
}) {
  // TanStack Table returns new functions each render, which the React Compiler
  // can't memoize safely, so this component opts out (known library limitation).
  "use no memo";
  const common = useTranslations("Common");
  const search = searchPlaceholder ?? common("search");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });
  const rows = table.getRowModel().rows;
  const filtered = table.getFilteredRowModel().rows.map((r) => r.original);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" aria-label={search} placeholder={search} value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />
        </div>
        {toolbar}
        {csv && (
          <Button variant="outline" className="ml-auto" onClick={() => downloadCsv(csv.filename, toCsv(filtered, csv.columns))}>
            <Download /> {common("exportCsv")}
          </Button>
        )}
      </div>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => (
                  <TableHead key={h.id} className={(h.column.columnDef.meta as { className?: string } | undefined)?.className}>
                    {h.isPlaceholder ? null : h.column.getCanSort() ? (
                      <button className="inline-flex items-center gap-1" onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <ArrowUpDown className="size-3 opacity-50" />
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className={(cell.column.columnDef.meta as { className?: string } | undefined)?.className}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-8 text-center text-muted-foreground">{globalFilter ? common("noResults") : emptyText ?? common("empty")}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {table.getPageCount() > 1 && (
        <div className="flex flex-wrap items-center justify-end gap-2 text-sm print:hidden">
          <span className="text-muted-foreground">{common("page", { current: table.getState().pagination.pageIndex + 1, total: table.getPageCount() })}</span>
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>{common("previous")}</Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>{common("next")}</Button>
        </div>
      )}
    </div>
  );
}
