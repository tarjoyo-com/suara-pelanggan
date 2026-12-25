import React, { useState } from 'react';
import { Monitor } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EEF2F6] via-[#E2E8F0]/70 to-[#DBEAFE]/50 text-[#475569] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Monitor className="w-8 h-8 mb-2 text-[#1D4ED8]/70" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs font-medium text-[#475569] px-4 text-center">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
