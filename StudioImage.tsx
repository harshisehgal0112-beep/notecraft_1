import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

interface StudioImageProps {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
  gradientClass?: string;
}

export function StudioImage({
  src,
  alt,
  fallbackLabel,
  className = 'w-full h-full object-cover',
  gradientClass = 'from-indigo-500/20 via-teal-500/15 to-amber-500/20',
}: StudioImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br ${gradientClass} text-slate-600 dark:text-slate-300 p-4 text-center`}
      >
        <ImageIcon className="w-6 h-6 opacity-75" />
        <span className="text-xs font-medium">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
