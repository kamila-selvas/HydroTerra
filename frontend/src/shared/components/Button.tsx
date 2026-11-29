import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded font-semibold transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-55 whitespace-nowrap',
  {
    variants: {
      variant: {
        primary: 'bg-brand-secondary text-white hover:bg-brand-forest active:bg-brand-forest-hover',
        hydro: 'bg-hydro text-white hover:bg-hydro-hover',
        outline:
          'border border-border-interactive bg-surface-card text-ink-primary hover:bg-surface-subtle hover:border-ink-primary',
        danger: 'bg-status-error text-white hover:bg-[#991B1B]',
        'danger-outline':
          'border border-status-error bg-surface-card text-status-error hover:bg-status-error-bg',
        ghost: 'bg-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
      },
      size: {
        sm: 'min-h-[34px] px-3 py-1.5 text-[13px]',
        md: 'min-h-[38px] px-4 py-2 text-sm',
        lg: 'min-h-[44px] px-5 py-2.5 text-[15px]',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
