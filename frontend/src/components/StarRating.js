'use client';

import { useState } from 'react';

const SIZES = {
  sm: 'w-3.5 h-3.5',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export default function StarRating({
  value = 0,
  interactive = false,
  onChange,
  size = 'md',
}) {
  const [hoverValue, setHoverValue] = useState(0);
  const displayValue = interactive && hoverValue > 0 ? hoverValue : Number(value) || 0;
  const iconClass = SIZES[size] || SIZES.md;

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => interactive && setHoverValue(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(displayValue);
        const starSvg = (
          <svg
            className={`${iconClass} transition-colors ${
              filled ? 'text-amber-400 fill-amber-400' : 'text-slate-600 fill-transparent'
            }`}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
            />
          </svg>
        );

        if (!interactive) {
          return <span key={star}>{starSvg}</span>;
        }

        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHoverValue(star)}
            onClick={() => onChange && onChange(star)}
            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            className="p-0.5 rounded hover:scale-110 transition-transform focus:outline-none"
          >
            {starSvg}
          </button>
        );
      })}
    </div>
  );
}
