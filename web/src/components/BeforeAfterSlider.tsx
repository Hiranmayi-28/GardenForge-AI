import React, { useState } from 'react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Original Sketch',
  afterLabel = 'AI Render',
  className = '',
}) => {
  const [position, setPosition] = useState(52);

  return (
    <div
      className={`relative select-none overflow-hidden rounded-2xl border border-cream-200 bg-forest-950 shadow-lg ${className}`}
    >
      <img
        src={afterUrl}
        alt={afterLabel}
        className="block h-full w-full object-cover"
        draggable={false}
      />

      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={beforeLabel}
          className="block h-full w-full object-cover"
          draggable={false}
        />
      </div>

      {/* Divider Line & Handle */}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.45)]"
        style={{ left: `${position}%` }}
      >
        <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-forest-900 text-xs font-bold text-white shadow-xl">
          ↔
        </div>
      </div>

      {/* Labels */}
      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-forest-950/80 px-3 py-1 text-xs font-medium text-cream-50 backdrop-blur">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-brass-500/90 px-3 py-1 text-xs font-semibold text-forest-950 backdrop-blur">
        {afterLabel}
      </span>

      <input
        type="range"
        min={2}
        max={98}
        value={position}
        aria-label="Compare before and after"
        onChange={(e) => setPosition(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
};
