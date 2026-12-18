import React, { useState } from 'react';
import { formatCompactINR } from '../../utils/formatINR';

export default function ProjectionAreaChart({ baselinePoints, simulatedPoints }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const width = 720;
  const height = 280;
  const pad = { top: 24, right: 20, bottom: 34, left: 66 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    ...baselinePoints.map((p) => p.corpus),
    ...simulatedPoints.map((p) => p.corpus),
    1000000
  );
  const yMax = maxVal * 1.08;

  const n = simulatedPoints.length;
  const xScale = (idx) => pad.left + (n > 1 ? (idx / (n - 1)) * plotW : 0);
  const yScale = (val) => pad.top + plotH - (val / yMax) * plotH;

  const buildLinePath = (pts, key) =>
    pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(idx).toFixed(1)} ${yScale(p[key]).toFixed(1)}`)
      .join(' ');

  const buildAreaPath = (pts, key) => {
    if (!pts.length) return '';
    const line = buildLinePath(pts, key);
    const lastX = xScale(pts.length - 1).toFixed(1);
    const firstX = xScale(0).toFixed(1);
    const bottomY = (pad.top + plotH).toFixed(1);
    return `${line} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  const simLine = buildLinePath(simulatedPoints, 'corpus');
  const simArea = buildAreaPath(simulatedPoints, 'corpus');
  const baseLine = buildLinePath(baselinePoints, 'corpus');
  const investedLine = buildLinePath(simulatedPoints, 'invested');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMax * t);
  const activeIdx = hoverIdx !== null ? hoverIdx : n - 1;
  const activeSim = simulatedPoints[activeIdx];
  const activeBase = baselinePoints[activeIdx];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#16A34A] inline-block" />
            Simulated Plan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#FACC15] inline-block" />
            Flat 0% Step-Up
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t border-dashed border-[#6B7280] inline-block" />
            Total Invested
          </span>
        </div>

        {activeSim && activeBase && (
          <div className="text-xs bg-[#FFF475] border border-[#F3E24E] rounded-full px-3.5 py-1 flex flex-wrap items-center gap-3 shadow-sm">
            <span className="font-bold text-[#111111]">{activeSim.label}:</span>
            <span className="text-[#16A34A] font-bold">
              {formatCompactINR(activeSim.corpus)}
            </span>
            <span className="text-[#111111]/75 font-medium">
              Base {formatCompactINR(activeBase.corpus)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label="Wealth projection comparison chart"
      >
        <defs>
          <linearGradient id="simGradLight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16A34A" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((val, idx) => {
          const y = yScale(val);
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
                {val === 0 ? '₹0' : formatCompactINR(val, { decimals: 1 })}
              </text>
            </g>
          );
        })}

        <path d={simArea} fill="url(#simGradLight)" />
        <path
          d={investedLine}
          fill="none"
          stroke="#9CA3AF"
          strokeWidth="1.75"
          strokeDasharray="5 5"
        />
        <path d={baseLine} fill="none" stroke="#FACC15" strokeWidth="2.5" />
        <path d={simLine} fill="none" stroke="#16A34A" strokeWidth="3" />

        {activeSim && (
          <g>
            <line
              x1={xScale(activeIdx)}
              x2={xScale(activeIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#D1D5DB"
              strokeDasharray="3 3"
            />
            <circle
              cx={xScale(activeIdx)}
              cy={yScale(activeBase.corpus)}
              r={4.5}
              fill="#FACC15"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle
              cx={xScale(activeIdx)}
              cy={yScale(activeSim.corpus)}
              r={5.5}
              fill="#16A34A"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
        )}

        {simulatedPoints.map((pt, idx) => {
          const x = xScale(idx);
          const colW = plotW / Math.max(n - 1, 1);
          const showLabel = n <= 12 || idx === 0 || idx === n - 1 || idx % Math.ceil(n / 8) === 0;
          return (
            <g
              key={pt.year}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x - colW / 2}
                y={pad.top}
                width={colW}
                height={plotH}
                fill="transparent"
              />
              {showLabel && (
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    activeIdx === idx ? 'fill-[#111111] font-bold' : 'fill-[#6B7280]'
                  }`}
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
