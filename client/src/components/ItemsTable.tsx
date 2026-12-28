import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useDeleteItem } from "../hooks/useItemsApi";
import { describeError } from "../lib/formErrors";
import type { ItemDto } from "../types/api";
import { Card } from "./Card";
import { ConfirmDialog } from "./ConfirmDialog";
import { FreshnessPill } from "./FreshnessPill";
import { useToast } from "./Toast";

const PAGE_SIZE = 10;

// YYYY-MM-DD → "12 Dec 2026". Parsed and printed as UTC so the day never shifts with the viewer's timezone.
const formatDay = (day: string | null): string =>
  day === null
    ? "—"
    : new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const formatQuantity = (item: ItemDto): string => (item.unit ? `${item.quantity} ${item.unit}` : String(item.quantity));

const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-surface-secondary hover:text-text-primary";

const PencilIcon = (): JSX.Element => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
);

const TrashIcon = (): JSX.Element => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14H6L5 6" />
  </svg>
);

type ItemsTableProps = {
  title: string;
  items: ItemDto[];
  empty: ReactNode; // shown when the list itself is empty (not when a search matches nothing)
  editingId?: string | null;
  onEdit?: (item: ItemDto) => void; // omitted → no Edit button (the expiring page)
  showCookIt?: boolean;
  onDeleted?: (id: string) => void;
};

// Shared by /dashboard and /dashboard/expiring: search, table (stacked cards below 768px), pagination, delete confirm.
export const ItemsTable = ({ title, items, empty, editingId = null, onEdit, showCookIt = false, onDeleted }: ItemsTableProps): JSX.Element => {
  const toast = useToast();
  const remove = useDeleteItem();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<ItemDto | null>(null);

  const needle = search.trim().toLowerCase();
  const matches = needle ? items.filter((item) => item.name.toLowerCase().includes(needle)) : items;
  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const current = Math.min(page, pageCount); // rows can disappear (delete, refetch) while on the last page
  const rows = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const confirmDelete = (): void => {
    if (!toDelete) return;
    const target = toDelete;
    remove.mutate(target.id, {
      onSuccess: () => {
        toast.show("success", `${target.name} removed`);
        onDeleted?.(target.id);
        setToDelete(null);
      },
      onError: (err) => {
        toast.show("error", describeError(err).message ?? "Couldn't delete that item. Try again.");
        setToDelete(null);
      },
    });
  };

  const actions = (item: ItemDto): JSX.Element => (
    <div className="flex items-center justify-end gap-1">
      {showCookIt && (
        <Link to="/fridge-chef" className="mr-1 text-sm font-semibold text-accent hover:underline">
          Cook it
        </Link>
      )}
      {onEdit && (
        <button type="button" className={iconButton} aria-label={`Edit ${item.name}`} onClick={() => onEdit(item)}>
          <PencilIcon />
        </button>
      )}
      <button type="button" className={iconButton} aria-label={`Delete ${item.name}`} onClick={() => setToDelete(item)}>
        <TrashIcon />
      </button>
    </div>
  );

  const rowTint = (item: ItemDto): string => (item.id === editingId ? "bg-accent-light" : "");

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">{title}</h2>
        {items.length > 0 && (
          <input
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm placeholder:text-text-muted sm:w-64"
          />
        )}
      </div>

      {items.length === 0 ? (
        empty
      ) : matches.length === 0 ? (
        <p className="py-6 text-center text-text-secondary">No items match “{search.trim()}”.</p>
      ) : (
        <>
          <table className="hidden w-full text-left text-sm md:table">
            <thead>
              <tr className="border-b border-border text-xs text-text-secondary">
                <th className="py-2 pr-3 font-medium">Item</th>
                <th className="py-2 pr-3 font-medium">Quantity</th>
                <th className="py-2 pr-3 font-medium">Purchased</th>
                <th className="py-2 pr-3 font-medium">Expires</th>
                <th className="py-2 pr-3 font-medium">Freshness</th>
                <th className="py-2 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} id={`item-row-${item.id}`} className={`border-b border-border last:border-0 ${rowTint(item)}`}>
                  <td className="py-3 pr-3 font-semibold">{item.name}</td>
                  <td className="py-3 pr-3">{formatQuantity(item)}</td>
                  <td className="py-3 pr-3 text-text-secondary">{formatDay(item.purchaseDate)}</td>
                  <td className="py-3 pr-3 text-text-secondary">{formatDay(item.expiry)}</td>
                  <td className="py-3 pr-3">
                    <FreshnessPill daysLeft={item.daysLeft} />
                  </td>
                  <td className="py-3">{actions(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((item) => (
              <li key={item.id} id={`item-card-${item.id}`} className={`rounded-lg border border-border p-3 ${rowTint(item)}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-text-secondary">{formatQuantity(item)}</p>
                  </div>
                  <FreshnessPill daysLeft={item.daysLeft} />
                </div>
                <p className="mt-2 text-xs text-text-secondary">
                  Purchased {formatDay(item.purchaseDate)} · Expires {formatDay(item.expiry)}
                </p>
                <div className="mt-2">{actions(item)}</div>
              </li>
            ))}
          </ul>

          {pageCount > 1 && (
            <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
              <button type="button" className="font-semibold text-accent disabled:text-text-muted" disabled={current === 1} onClick={() => setPage(current - 1)}>
                Previous
              </button>
              <span className="text-text-secondary">
                Page {current} of {pageCount}
              </span>
              <button type="button" className="font-semibold text-accent disabled:text-text-muted" disabled={current === pageCount} onClick={() => setPage(current + 1)}>
                Next
              </button>
            </nav>
          )}
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this item?"
        message={toDelete ? `${toDelete.name} will be removed from your pantry. This can't be undone.` : ""}
        confirmLabel="Delete"
        busy={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </Card>
  );
};
