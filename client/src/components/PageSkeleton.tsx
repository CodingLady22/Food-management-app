import { Container } from "./Container";
import { Skeleton } from "./Skeleton";

// Full-page loading state while the session is being resolved.
export const PageSkeleton = (): JSX.Element => (
  <Container className="py-8" aria-busy="true" aria-label="Loading">
    <Skeleton className="h-8 w-48" />
    <div className="mt-6 grid gap-6 md:grid-cols-3">
      <Skeleton className="h-28" />
      <Skeleton className="h-28" />
      <Skeleton className="h-28" />
    </div>
    <Skeleton className="mt-6 h-64" />
  </Container>
);
