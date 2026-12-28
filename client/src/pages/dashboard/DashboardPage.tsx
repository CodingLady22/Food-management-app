import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Button, buttonStyles } from "../../components/Button";
import { Card } from "../../components/Card";
import { ErrorCard } from "../../components/ErrorCard";
import { ItemForm } from "../../components/ItemForm";
import { ItemsTable } from "../../components/ItemsTable";
import { Skeleton } from "../../components/Skeleton";
import { useItems } from "../../hooks/useItemsApi";
import type { ItemDto } from "../../types/api";

const quickCard = "flex items-center gap-3 rounded-xl p-5 font-bold transition-shadow hover:shadow-card";

const DashboardSkeleton = (): JSX.Element => (
  <div aria-busy="true" aria-label="Loading your pantry">
    <Skeleton className="mb-6 h-8 w-40" />
    <div className="mb-6 grid gap-6 md:grid-cols-3">
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Skeleton className="h-96" />
      <Skeleton className="h-96" />
    </div>
  </div>
);

export const DashboardPage = (): JSX.Element => {
  const items = useItems();
  const [editingId, setEditingId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const focusAfterRender = useRef(false);

  // The form is keyed by item id, so it remounts after setEditingId. Focus has to wait for the new form to exist,
  // otherwise it lands on the old form's input, which is about to be thrown away.
  useEffect(() => {
    if (!focusAfterRender.current) return;
    focusAfterRender.current = false;
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    formRef.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [editingId]);

  if (items.isPending) return <DashboardSkeleton />;
  if (items.isError) return <ErrorCard onRetry={() => void items.refetch()} retrying={items.isFetching} />;

  const { items: list, expiringSoonCount } = items.data;
  // Derived from the list, so an item that disappears (deleted, refetched away) drops out of edit mode by itself.
  const editing = list.find((item) => item.id === editingId) ?? null;

  const focusForm = (): void => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    formRef.current?.querySelector("input")?.focus({ preventScroll: true });
  };

  const startEdit = (item: ItemDto): void => {
    // Below 1024px the form is above the table, out of sight; bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      if (item.id === editingId) focusForm(); // already editing it: no remount coming
      else focusAfterRender.current = true;
    }
    setEditingId(item.id);
  };

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Inventory</h1>

      <div className="mb-6 grid gap-6 md:grid-cols-3">
        <Link to="/fridge-chef" className={`${quickCard} bg-mint`}>
          <span aria-hidden="true" className="text-2xl">🧊</span>
          Fridge Chef
        </Link>
        <Link to="/notes" className={`${quickCard} bg-mint`}>
          <span aria-hidden="true" className="text-2xl">📝</span>
          My Notes
        </Link>
        <div className={`${quickCard} justify-between bg-cream-yellow`}>
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="text-2xl">⏰</span>
            <div>
              <p>Soon to Expire</p>
              <p className="text-sm font-medium text-text-secondary">
                {expiringSoonCount} {expiringSoonCount === 1 ? "item expires" : "items expire"} within 7 days
              </p>
            </div>
          </div>
          <Link to="/dashboard/expiring" className={`${buttonStyles("secondary")} shrink-0`}>
            View Expiring
          </Link>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        <div ref={formRef} className="scroll-mt-20">
          <Card>
            <h2 className="mb-4 text-[17px] font-bold">{editing ? `Edit ${editing.name}` : "Add New Item"}</h2>
            <ItemForm key={editing?.id ?? "new"} editing={editing} onCancelEdit={() => setEditingId(null)} onSaved={() => setEditingId(null)} />
          </Card>
        </div>

        <ItemsTable
          title="Pantry Inventory"
          items={list}
          editingId={editing?.id ?? null}
          onEdit={startEdit}
          onDeleted={(id) => setEditingId((current) => (current === id ? null : current))}
          empty={
            <div className="py-6 text-center">
              <p className="text-text-secondary">Your pantry is empty. Add an item or snap a photo of your groceries.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Button onClick={focusForm}>Add an item</Button>
                <Button variant="secondary" disabled>
                  📷 Snap to Add · Coming soon
                </Button>
              </div>
            </div>
          }
        />
      </div>
    </>
  );
};
