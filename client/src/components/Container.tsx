import type { HTMLAttributes } from "react";

// Page width: 1280px max, centred, 24px side padding (16px on mobile).
export const Container = ({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>): JSX.Element => (
  <div className={`mx-auto w-full max-w-[1280px] px-4 md:px-6 ${className}`} {...rest} />
);
