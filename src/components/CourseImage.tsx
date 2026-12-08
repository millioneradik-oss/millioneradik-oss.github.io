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
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 text-slate-500 p-4 text-center ${className}`}
      >
        <BookOpen className="w-7 h-7 text-blue-700 mb-2" strokeWidth={1.75} />
        <span className="text-xs font-medium text-slate-700 line-clamp-2 max-w-[220px]">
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
