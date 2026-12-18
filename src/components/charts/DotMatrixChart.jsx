import React, { useMemo, useState } from 'react';
import { formatCompactINR, formatINR } from '../../utils/formatINR';

/**
 * Dotted vertical bar-dot matrix chart inspired by modern fintech UI.
 * Displays columns as stacks of circles, highlighting the selected or peak bar
 * in bright butter-yellow (#FACC15 / #FFF475) with a floating yellow tooltip card.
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
      <div className="h-[220px] flex items-center justify-center rounded-2xl bg-[#F2F9F1] border border-[#E8EFE8] text-xs text-[#6B7280]">
        Add expenses to view your dotted spending trend.
      </div>
    );
  }

  const activeIdx =
    selectedIdx !== null && items[selectedIdx] ? selectedIdx : peakIndex;
  const activeItem = items[activeIdx];

  const width = 620;
  const height = 225;
  const pad = { top: 48, right: 18, bottom: 28, left: 18 };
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

  // Position floating yellow tooltip box near the highlighted peak dot
  const tooltipW = 148;
  const tooltipH = 44;
  let tooltipX = activeX + 14;
  if (tooltipX + tooltipW > width - 8) {
    tooltipX = Math.max(8, activeX - tooltipW - 14);
  }
  const tooltipY = Math.max(6, Math.min(height - pad.bottom - tooltipH - 6, activeTopY - 12));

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
              {/* Invisible wide hit area */}
              <rect
                x={pad.left + colW * idx}
                y={pad.top - 10}
                width={colW}
                height={plotH + 34}
                fill="transparent"
              />

              {/* Subtle inactive track dots */}
              {Array.from({ length: dotCount }).map((_, dIdx) => {
                const cy = pad.top + plotH - (dIdx + 0.5) * stepY;
                const isTopDot = dIdx === dotCount - 1;

                if (isActive && isTopDot) {
                  return (
                    <g key={dIdx}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={dotRadius + 2.5}
                        fill="#FFFFFF"
                        stroke="#FACC15"
                        strokeWidth="2.8"
                      />
                    </g>
                  );
                }

                return (
                  <circle
                    key={dIdx}
                    cx={cx}
                    cy={cy}
                    r={dotRadius}
                    fill={isActive ? '#FACC15' : '#6B7280'}
                    opacity={isActive ? 1 : 0.72}
                  />
                );
              })}

              {/* X-axis label */}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className={`text-[10px] ${
                  isActive ? 'fill-[#111111] font-bold' : 'fill-[#6B7280] font-medium'
                }`}
              >
                {item.shortLabel || item.label}
              </text>
            </g>
          );
        })}

        {/* Floating Yellow Tooltip Card */}
        {activeItem && (
          <g transform={`translate(${tooltipX}, ${tooltipY})`} className="pointer-events-none">
            <rect
              x="0"
              y="0"
              width={tooltipW}
              height={tooltipH}
              rx="12"
              fill="#FFF475"
              stroke="#F3E24E"
              strokeWidth="1"
            />
            <text
              x="12"
              y="19"
              className="fill-[#111111] text-[13px] font-bold"
            >
              {activeItem.value >= 100000
                ? formatCompactINR(activeItem.value)
                : formatINR(activeItem.value)}
            </text>
            <text
              x="12"
              y="34"
              className="fill-[#111111] text-[10px] font-medium opacity-75"
            >
              {activeItem.label} · {valueLabel}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
