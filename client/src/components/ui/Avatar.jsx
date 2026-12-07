import { useState } from 'react';

const sizes = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-20 w-20 text-xl',
  xl: 'h-28 w-28 text-3xl',
};

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export default function Avatar({ name = '', src = '', size = 'md', className = '' }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-lime-soft font-semibold text-ink ring-1 ring-ink/5 ${sizes[size] || sizes.md} ${className}`}
      aria-hidden={!name}
    >
      <span>{initials(name)}</span>
      {src && !failed && (
        <img
          src={src}
          alt={name ? `${name}'s avatar` : 'Avatar'}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </span>
  );
}
