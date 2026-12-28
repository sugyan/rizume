import type { ReactNode } from "react";

/** A drawing of 24 by 24 units for a button, in the color of its text. */
export function Icon({
  children,
  size = "size-5",
}: {
  children: ReactNode;
  size?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`block ${size}`}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
