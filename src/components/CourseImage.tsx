import { BookOpen } from 'lucide-react';
import { useState } from 'react';

interface CourseImageProps {
  src: string;
  alt: string;
  titleFallback: string;
  className?: string;
}

export function CourseImage({ src, alt, titleFallback, className = '' }: CourseImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0E1117] via-[#151922] to-[#1E2430] text-zinc-300 p-4 text-center ${className}`}
      >
        <BookOpen className="w-7 h-7 text-amber-400 mb-2" strokeWidth={1.75} />
        <span className="text-xs font-medium text-zinc-200 line-clamp-2 max-w-[220px]">
          {titleFallback}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
