import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'btn-primary',
  dark: 'btn-dark',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
};

const sizes = {
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg',
};

export function buttonClass(variant = 'primary', size = 'md', extra = '') {
  return `btn ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${extra}`;
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className = '',
  children,
  type = 'button',
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClass(variant, size, className)}
      {...props}
    >
      {loading ? (
        <Loader2 size={17} className="animate-spin" />
      ) : (
        Icon && <Icon size={size === 'sm' ? 15 : 17} />
      )}
      {children}
    </button>
  );
}
