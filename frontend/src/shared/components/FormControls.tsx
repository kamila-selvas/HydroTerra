import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';

const baseFieldStyles =
  'w-full min-h-[40px] rounded border border-border-interactive bg-surface-card px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary transition-colors hover:border-ink-primary focus:border-hydro focus:ring-1 focus:ring-hydro disabled:cursor-not-allowed disabled:border-border-subtle disabled:bg-surface-subtle disabled:text-ink-secondary';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  unit?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, unit, ...props }, ref) => {
    if (unit) {
      return (
        <div className="flex items-stretch">
          <input
            ref={ref}
            className={cn(
              baseFieldStyles,
              'rounded-r-none',
              hasError && 'border-status-error bg-[#FFFDFD]',
              className,
            )}
            {...props}
          />
          <span className="inline-flex items-center whitespace-nowrap rounded-r border border-l-0 border-border-interactive bg-surface-subtle px-3 text-[13px] font-semibold text-ink-secondary">
            {unit}
          </span>
        </div>
      );
    }

    return (
      <input
        ref={ref}
        className={cn(baseFieldStyles, hasError && 'border-status-error bg-[#FFFDFD]', className)}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(baseFieldStyles, hasError && 'border-status-error bg-[#FFFDFD]', className)}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        baseFieldStyles,
        'min-h-[88px] resize-y',
        hasError && 'border-status-error bg-[#FFFDFD]',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink-primary">
        {label}
        {required && <span className="ml-1 text-status-error">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[12.5px] text-ink-secondary">{hint}</p>}
      {error && (
        <p role="alert" className="text-[12.5px] font-semibold text-status-error">
          {error}
        </p>
      )}
    </div>
  );
}
