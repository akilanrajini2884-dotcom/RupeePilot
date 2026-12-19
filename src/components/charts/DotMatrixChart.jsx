import React, { useMemo, useState } from 'react';
import { formatCompactINR, formatINR } from '../../utils/formatINR';

/**
 * Dotted vertical bar-dot matrix chart in the crimson-red & soft-rose palette.
 * Regular columns use muted grey dots (#9CA3AF), while the active/peak column
 * glows in crimson red (#E11D2E) with a #FEE2E2 ring and floating tooltip card.
 */
export default function DotMatrixChart({ items, valueLabel = 'Total Spend' }) {
  const peakIndex = useMemo(() => {
    if (!items || items.length === 0) return 0;
    let maxIdx = 0;
    items.forEach((item, idx) => {
      if ((item.value || 0) > (items[maxIdx].value || 0)) {
        maxIdx = idx;
      }
    });
    return maxIdx;
  }, [items]);

  const [selectedIdx, setSelectedIdx] = useState(null);

  if (!items || items.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center rounded-2xl bg-[#F8F9FA] border border-[#ECEEF2] text-xs text-[#6B7280]">
        Add expenses to view your spending trend.
      </div>
    );
  }

  const activeIdx =
    selectedIdx !== null && items[selectedIdx] ? selectedIdx : peakIndex;
  const activeItem = items[activeIdx];

  const width = 620;
  const height = 225;
  const pad = { top: 52, right: 18, bottom: 28, left: 18 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(...items.map((d) => d.value || 0), 1);
  const maxDots = 15;
  const dotRadius = items.length > 16 ? 3.2 : 4.2;
  const stepY = plotH / maxDots;
  const colW = plotW / items.length;

  const activeX = pad.left + colW * activeIdx + colW / 2;
  const activeDotsCount = Math.max(
    1,
    Math.round(((activeItem?.value || 0) / maxVal) * maxDots)
  );
  const activeTopY = pad.top + plotH - activeDotsCount * stepY;

  const tooltipW = 154;
  const tooltipH = 44;
  let tooltipX = activeX + 14;
  if (tooltipX + tooltipW > width - 8) {
    tooltipX = Math.max(8, activeX - tooltipW - 14);
  }
  const tooltipY = Math.max(6, Math.min(height - pad.bottom - tooltipH - 6, activeTopY - 14));

  return (
    <div className="w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Spending dot matrix chart"
      >
        {items.map((item, idx) => {
          const cx = pad.left + colW * idx + colW / 2;
          const isActive = idx === activeIdx;
          const dotCount =
            item.value > 0
              ? Math.max(1, Math.round((item.value / maxVal) * maxDots))
              : 1;

          return (
            <g
              key={item.id || item.label || idx}
              onMouseEnter={() => setSelectedIdx(idx)}
              onClick={() => setSelectedIdx(idx)}
              className="cursor-pointer"
            >
              <rect
                x={pad.left + colW * idx}
                y={pad.top - 10}
                width={colW}
                height={plotH + 34}
                fill="transparent"
              />

              {Array.from({ length: dotCount }).map((_, dIdx) => {
                const cy = pad.top + plotH - (dIdx + 0.5) * stepY;
                const isTopDot = dIdx === dotCount - 1;

                if (isActive && isTopDot) {
                  return (
                    <circle
                      key={dIdx}
                      cx={cx}
                      cy={cy}
                      r={dotRadius + 2.5}
                      fill="#FEE2E2"
                      stroke="#E11D2E"
                      strokeWidth="2.8"
                    />
                  );
                }

                return (
                  <circle
                    key={dIdx}
                    cx={cx}
                    cy={cy}
                    r={dotRadius}
                    fill={isActive ? '#E11D2E' : '#9CA3AF'}
                    opacity={isActive ? 1 : 0.5}
                  />
                );
              })}

              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className={`text-[10px] ${
                  isActive ? 'fill-[#E11D2E] font-bold' : 'fill-[#6B7280] font-medium'
                }`}
              >
                {item.shortLabel || item.label}
              </text>
            </g>
          );
        })}

        {/* Floating Crimson-Red Tooltip Card */}
        {activeItem && (
          <g transform={`translate(${tooltipX}, ${tooltipY})`} className="pointer-events-none">
            <rect
              x="0"
              y="0"
              width={tooltipW}
              height={tooltipH}
              rx="12"
              fill="#E11D2E"
            />
            <text
              x="12"
              y="19"
              className="fill-white text-[13px] font-bold"
            >
              {activeItem.value >= 100000
                ? formatCompactINR(activeItem.value)
                : formatINR(activeItem.value)}
            </text>
            <text
              x="12"
              y="34"
              className="fill-[#FEE2E2] text-[10px] font-medium"
            >
              {activeItem.label} · {valueLabel}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
