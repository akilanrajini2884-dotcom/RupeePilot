import React, { useState } from 'react';
import { formatCompactINR, formatINR } from '../../utils/formatINR';

export default function DonutChart({ items, centerLabel = 'Total' }) {
  const [activeIdx, setActiveIdx] = useState(null);

  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  const size = 186;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const activeItem = activeIdx !== null ? items[activeIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {items.map((item, idx) => {
            const pct = item.value / total;
            const dashLength = pct * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += dashLength;

            const isActive = activeIdx === idx;
            const dimmed = activeIdx !== null && !isActive;

            return (
              <circle
                key={item.id || item.name}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(0, dashLength - 2)} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                opacity={dimmed ? 0.3 : 1}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className="cursor-pointer transition-all duration-150"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] truncate max-w-[110px]">
            {activeItem ? activeItem.name : centerLabel}
          </span>
          <span className="text-lg font-bold text-white mt-0.5">
            {formatCompactINR(activeItem ? activeItem.value : total)}
          </span>
          <span className="text-[11px] text-[#6B7AFF] font-semibold">
            {activeItem
              ? `${((activeItem.value / total) * 100).toFixed(1)}%`
              : `${items.length} categories`}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-1.5">
        {items.map((item, idx) => {
          const pct = ((item.value / total) * 100).toFixed(1);
          const isActive = activeIdx === idx;
          return (
            <div
              key={item.id || item.name}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-2xl cursor-pointer transition-colors ${
                isActive ? 'bg-[#1E2542]' : 'hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <p className="text-xs font-medium text-white truncate">{item.name}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-white">{formatINR(item.value)}</p>
                <p className="text-[10px] text-[#94A3B8]">{pct}%</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
