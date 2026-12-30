import { useEffect, useState } from 'react';

export default function ImageWithFallback({ src, alt, className = '', loading = 'lazy', ...props }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <img
      src={failed || !src ? '/placeholder.svg' : src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      {...props}
    />
  );
}
