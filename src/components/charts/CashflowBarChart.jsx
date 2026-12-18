import React, { useState } from 'react';
import { formatCompactINR, formatINR } from '../../utils/formatINR';

export default function CashflowBarChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center rounded-2xl bg-[#F2F9F1] border border-[#E8EFE8] text-xs text-[#6B7280]">
        No monthly transactions yet. Add income or expenses to view the Income vs Expense chart.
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
    50000
  );
  const yMax = Math.ceil(maxVal / 25000) * 25000;
  const ticks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

  const groupWidth = plotW / data.length;
  const barWidth = Math.min(26, groupWidth * 0.28);
  const gap = 6;

  const yScale = (v) => pad.top + plotH - (v / yMax) * plotH;

  return (
    <div className="relative w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-4 text-xs text-[#6B7280] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#111111]" />
            Expenses
          </span>
        </div>

        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs bg-[#FFF475] border border-[#F3E24E] rounded-full px-3 py-1 flex items-center gap-3 shadow-sm">
            <span className="font-bold text-[#111111]">{data[hoveredIdx].month}:</span>
            <span className="text-[#16A34A] font-semibold">
              In {formatINR(data[hoveredIdx].income)}
            </span>
            <span className="text-[#DC2626] font-semibold">
              Out {formatINR(data[hoveredIdx].expenses)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label="Income vs Expense bar chart"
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
                stroke="#E8EFE8"
                strokeDasharray={idx === 0 ? undefined : '4 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#6B7280] text-[11px]"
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
            { val: item.income, color: '#16A34A', x: startX },
            { val: item.expenses, color: '#111111', x: startX + barWidth + gap },
          ];

          return (
            <g
              key={item.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={pad.left + groupWidth * idx + 4}
                y={pad.top}
                width={groupWidth - 8}
                height={plotH}
                rx={10}
                fill={isHovered ? '#F2F9F1' : 'transparent'}
              />

              {bars.map((b, bIdx) => {
                const y = yScale(b.val);
                const h = Math.max(3, pad.top + plotH - y);
                return (
                  <rect
                    key={bIdx}
                    x={b.x}
                    y={y}
                    width={barWidth}
                    height={h}
                    rx={6}
                    fill={b.color}
                    opacity={hoveredIdx === null || isHovered ? 0.92 : 0.45}
                    className="transition-opacity duration-150"
                  />
                );
              })}

              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                className={`text-[11px] font-medium ${
                  isHovered ? 'fill-[#111111] font-bold' : 'fill-[#6B7280]'
                }`}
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
