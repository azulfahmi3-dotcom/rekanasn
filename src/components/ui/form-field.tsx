import * as React from "react";
import { cn } from "@/lib/cn";

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

/**
 * Wrapper form field sesuai Modern Web Guidance:
 * - Label eksplisit terhubung via htmlFor/id
 * - Hint diletakkan DI ATAS input agar tidak tertutup autocomplete popover / keyboard mobile
 * - Error diumumkan lewat teks + ikon non-warna (tidak mengandalkan warna saja)
 */
export function FormField({
  id,
  label,
  required,
  hint,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-semibold text-ink tracking-tight"
      >
        {label}
        {required ? (
          <span className="ml-1 text-brick" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-slate leading-relaxed">
          {hint}
        </p>
      ) : null}

      {children}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-brick flex items-start gap-1.5 pt-0.5"
        >
          <span aria-hidden="true" className="font-bold">
            !
          </span>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export const inputBaseClasses = cn(
  "w-full min-h-12 rounded-lg bg-surface px-3.5 py-2.5 text-base text-ink",
  "border border-stone placeholder:text-slate/70",
  "transition-colors focus:border-emerald focus:outline-none",
  "aria-[invalid=true]:border-brick aria-[invalid=true]:bg-brick-soft/50"
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(inputBaseClasses, className)} {...props} />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn(inputBaseClasses, className)} {...props}>
    {children}
  </select>
));
Select.displayName = "Select";
