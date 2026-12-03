"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { Pill } from "./pill";

/** The bordered form box from Paper: small grey label over the value. */
export function FieldBox({ label, htmlFor, children }: { label: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-[10px] border border-edge px-3 py-2 focus-within:border-cobalt">
      <label htmlFor={htmlFor} className="text-xs text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

/** A text field: label inside the box, borderless input below it. */
export function TextField({
  label,
  id,
  ...input
}: { label: ReactNode; id: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldBox label={label} htmlFor={id}>
      <input
        id={id}
        {...input}
        className="w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
      />
    </FieldBox>
  );
}

/** A pick-one field: pills that wrap inside the box. */
export function ChoiceField({
  label,
  options,
  value,
  onChange,
}: {
  label: ReactNode;
  options: string[];
  value?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-edge px-3 pt-2 pb-2.5" role="radiogroup">
      <span className="text-xs text-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <Pill key={o} size="field" selected={o === value} onClick={() => onChange(o)}>
            {o}
          </Pill>
        ))}
      </div>
    </div>
  );
}

/** − N + stepper ("1 person"). */
export function Stepper({
  value,
  min,
  max,
  onChange,
  format,
  className = "w-37",
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
  className?: string;
}) {
  return (
    <div className={`flex shrink-0 items-center justify-between rounded-[10px] border border-edge px-1.5 ${className}`}>
      <button
        type="button"
        aria-label="Fewer"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="size-8 text-lg text-muted disabled:text-faint"
      >
        −
      </button>
      <span className="whitespace-nowrap text-base text-ink">{format(value)}</span>
      <button
        type="button"
        aria-label="More"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="size-8 text-lg text-cobalt disabled:text-faint"
      >
        +
      </button>
    </div>
  );
}
