import type { ButtonHTMLAttributes } from "react";

const LOOKS = {
  /** Cobalt, the one main action ("Call next: Priya"). Grey when disabled. */
  primary: "bg-cobalt text-white disabled:bg-line disabled:text-faint",
  /** Outlined ("Go back one place"). */
  secondary: "border border-edge bg-white text-ink disabled:text-faint",
  /** Solid white on a coloured band ("Served"). */
  onBand: "bg-white text-green",
  /** Outlined white on a coloured band ("No-show"). */
  onBandOutline: "border border-white/50 text-white",
  /** Red text: only for removing or ending something ("Leave the queue"). */
  danger: "text-red",
} as const;

export function Button({
  look = "primary",
  className = "",
  ...props
}: { look?: keyof typeof LOOKS } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const shape = look === "danger" ? "py-1" : "rounded-[10px] px-3 py-3";
  return (
    <button
      type="button"
      {...props}
      className={`flex items-center justify-center text-center text-base font-medium ${shape} ${LOOKS[look]} ${className}`}
    />
  );
}
