import { Link } from "react-router";
import { ErrorCard } from "../../components/ErrorCard";
import { ItemsTable } from "../../components/ItemsTable";
import { Skeleton } from "../../components/Skeleton";
import { useExpiringItems } from "../../hooks/useItemsApi";

export const ExpiringPage = (): JSX.Element => {
  const items = useExpiringItems();

  return (
    <>
      <Link to="/dashboard" className="text-sm font-semibold text-accent hover:underline">
        ← Back to Inventory
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold">Expiring within 7 days</h1>
      {items.isPending ? (
        <div aria-busy="true" aria-label="Loading expiring items">
          <Skeleton className="h-64" />
        </div>
      ) : items.isError ? (
        <ErrorCard onRetry={() => void items.refetch()} retrying={items.isFetching} />
      ) : (
        <ItemsTable
          title="Use these first"
          items={items.data}
          showCookIt
          empty={<p className="py-6 text-center text-text-secondary">Nothing expiring this week. Nice work. 🎉</p>}
        />
      )}
    </>
  );
};
