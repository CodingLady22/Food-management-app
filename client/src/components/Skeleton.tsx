// Loading placeholder for pages and rows — spinners are reserved for AI operations (ui-rules.md).
export const Skeleton = ({ className = "" }: { className?: string }): JSX.Element => (
  <div aria-hidden="true" className={`animate-pulse rounded-md bg-surface-secondary ${className}`} />
);
