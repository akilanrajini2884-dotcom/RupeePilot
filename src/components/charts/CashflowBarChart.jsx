import React, { useState } from 'react';
import { formatCompactINR, formatINR } from '../../utils/formatINR';

export default function CashflowBarChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center rounded-2xl bg-rp-alt border border-rp-border text-xs text-rp-muted">
        No monthly transactions yet. Add income or expenses to view the Income vs Spending chart.
      </div>
    );
  }

  const width = 640;
  const height = 240;
  const pad = { top: 20, right: 16, bottom: 32, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    ...data.flatMap((d) => [d.income || 0, d.expenses || 0]),
    10000
  );
  const yMax = Math.ceil(maxVal / 10000) * 10000;
  const ticks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

  const groupWidth = plotW / data.length;
  const barWidth = Math.min(24, groupWidth * 0.3);
  const gap = 4;

  const yScale = (v) => pad.top + plotH - ((v || 0) / yMax) * plotH;

  return (
    <div className="relative w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-4 text-xs text-rp-muted font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80]" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FB7185]" />
            Spending
          </span>
        </div>

        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs bg-rp-alt border border-rp-borderStrong rounded-full px-3.5 py-1 flex items-center gap-3 shadow-soft">
            <span className="font-bold text-rp-text">{data[hoveredIdx].month}:</span>
            <span className="text-rp-green font-semibold">
              In {formatINR(data[hoveredIdx].income)}
            </span>
            <span className="text-rp-coral font-semibold">
              Out {formatINR(data[hoveredIdx].expenses)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label="Income vs Spending bar chart"
      >
        {ticks.map((tick, idx) => {
          const y = yScale(tick);
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--rp-grid)"
                strokeDasharray={idx === 0 ? undefined : '4 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                style={{ fill: 'var(--rp-muted)' }}
                className="text-[11px]"
              >
                {tick === 0 ? '₹0' : formatCompactINR(tick, { decimals: 1 })}
              </text>
            </g>
          );
        })}

        {data.map((item, idx) => {
          const cx = pad.left + groupWidth * idx + groupWidth / 2;
          const totalGroupW = barWidth * 2 + gap;
          const startX = cx - totalGroupW / 2;
          const isHovered = hoveredIdx === idx;

          const bars = [
            { val: item.income || 0, color: '#4ADE80', x: startX },
            { val: item.expenses || 0, color: '#FB7185', x: startX + barWidth + gap },
          ];

          return (
            <g
              key={item.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={pad.left + groupWidth * idx + 2}
                y={pad.top}
                width={Math.max(4, groupWidth - 4)}
                height={plotH}
                rx={10}
                fill={isHovered ? 'rgba(82, 100, 255, 0.14)' : 'transparent'}
              />

              {bars.map((b, bIdx) => {
                const y = yScale(b.val);
                const h = b.val > 0 ? Math.max(3, pad.top + plotH - y) : 2;
                return (
                  <rect
                    key={bIdx}
                    x={b.x}
                    y={b.val > 0 ? y : pad.top + plotH - 2}
                    width={barWidth}
                    height={h}
                    rx={6}
                    fill={b.color}
                    opacity={b.val > 0 ? (hoveredIdx === null || isHovered ? 0.95 : 0.4) : 0.18}
                    className="transition-opacity duration-150"
                  />
                );
              })}

              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                style={{ fill: isHovered ? 'var(--rp-text)' : 'var(--rp-muted)' }}
                className={`text-[10px] ${isHovered ? 'font-bold' : 'font-medium'}`}
              >
                {item.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
