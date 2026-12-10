import * as React from 'react';
import Link from 'next/link';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { Spinner } from './Spinner';

const buttonStyles = cva(
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-ink shadow-soft hover:brightness-110 hover:shadow-lift',
        accent: 'bg-accent text-white shadow-soft hover:brightness-105 hover:shadow-lift',
        secondary: 'border border-line bg-surface text-ink hover:bg-surface-2',
        ghost: 'text-ink hover:bg-surface-2',
        danger: 'bg-danger text-white shadow-soft hover:brightness-110',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-6 text-base',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type CommonProps = VariantProps<typeof buttonStyles> & {
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
};

type ButtonProps = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    href?: undefined;
    children?: React.ReactNode;
  };
type LinkProps = CommonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> & {
    href: string;
    children?: React.ReactNode;
  };

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps | LinkProps>(
  function Button(props, ref) {
    const { variant, size, loading, leftIcon, rightIcon, className, children, ...rest } = props;
    const classes = cn(buttonStyles({ variant, size }), className);
    const content = (
      <>
        {loading ? <Spinner size="sm" /> : leftIcon}
        {children}
        {!loading && rightIcon}
      </>
    );
    if ('href' in rest && rest.href) {
      const { href, ...anchor } = rest as Omit<LinkProps, keyof CommonProps | 'children'>;
      return (
        <Link href={href} className={classes} ref={ref as React.Ref<HTMLAnchorElement>} {...anchor}>
          {content}
        </Link>
      );
    }
    const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        className={classes}
        disabled={loading || buttonProps.disabled}
        type={buttonProps.type ?? 'button'}
        {...buttonProps}
      >
        {content}
      </button>
    );
  },
);
