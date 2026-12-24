import React, { useMemo, useState } from 'react';
import { formatCompactINR, formatINR } from '../../utils/formatINR';

/**
 * Sleek Spending Trend line/area chart using a crisp white/electric-indigo line,
 * soft glowing indigo area fill, and readable light-grey axis labels.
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
      <div className="h-[220px] flex items-center justify-center rounded-2xl bg-[#161B33]/60 border border-white/[0.06] text-xs text-[#94A3B8]">
        Add expenses to view your spending trend.
      </div>
    );
  }

  const activeIdx =
    selectedIdx !== null && items[selectedIdx] ? selectedIdx : peakIndex;
  const activeItem = items[activeIdx];

  const width = 620;
  const height = 230;
  const pad = { top: 44, right: 20, bottom: 30, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxRaw = Math.max(...items.map((d) => d.value || 0), 1000);
  const yMax = maxRaw * 1.18;
  const yTicks = [0, 0.33, 0.66, 1].map((t) => yMax * t);

  const n = items.length;
  const xScale = (idx) =>
    n > 1 ? pad.left + (idx / (n - 1)) * plotW : pad.left + plotW / 2;
  const yScale = (val) => pad.top + plotH - ((val || 0) / yMax) * plotH;

  const points = items.map((item, idx) => ({
    x: xScale(idx),
    y: yScale(item.value || 0),
    item,
    idx,
  }));

  const buildSmoothLine = (pts) => {
    if (pts.length === 1) {
      return `M ${pad.left.toFixed(1)} ${pts[0].y.toFixed(1)} L ${(pad.left + plotW).toFixed(1)} ${pts[0].y.toFixed(1)}`;
    }
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const linePath = buildSmoothLine(points);
  const bottomY = (pad.top + plotH).toFixed(1);
  const areaPath =
    points.length === 1
      ? `${linePath} L ${(pad.left + plotW).toFixed(1)} ${bottomY} L ${pad.left.toFixed(1)} ${bottomY} Z`
      : `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${bottomY} L ${points[0].x.toFixed(1)} ${bottomY} Z`;

  const activePoint = points[activeIdx];
  const tooltipW = 156;
  const tooltipH = 44;
  let tooltipX = activePoint.x - tooltipW / 2;
  tooltipX = Math.max(pad.left, Math.min(width - pad.right - tooltipW, tooltipX));
  const tooltipY = Math.max(4, activePoint.y - tooltipH - 14);

  const colW = n > 1 ? plotW / (n - 1) : plotW;

  return (
    <div className="w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Spending trend chart"
      >
        <defs>
          <linearGradient id="spendingAreaIndigo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5264FF" stopOpacity="0.48" />
            <stop offset="60%" stopColor="#4B5EFF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#05060F" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="spendingLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6B7AFF" />
            <stop offset="50%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#6B7AFF" />
          </linearGradient>
          <filter id="indigoGlow" x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal Gridlines & Light-Grey Axis Labels */}
        {yTicks.map((val, idx) => {
          const y = yScale(val);
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.07)"
                strokeDasharray={idx === 0 ? undefined : '4 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#94A3B8] text-[10px] font-medium"
              >
                {val === 0 ? '₹0' : formatCompactINR(val, { decimals: 1 })}
              </text>
            </g>
          );
        })}

        {/* Glowing Indigo Area Fill */}
        <path d={areaPath} fill="url(#spendingAreaIndigo)" />

        {/* Soft Outer Indigo Glow Stroke */}
        <path
          d={linePath}
          fill="none"
          stroke="#5264FF"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.35"
          filter="url(#indigoGlow)"
        />

        {/* Crisp White / Electric-Indigo Main Line */}
        <path
          d={linePath}
          fill="none"
          stroke="url(#spendingLineGrad)"
          strokeWidth="2.75"
          strokeLinecap="round"
        />

        {/* Vertical Active Guide Line */}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={activePoint.y}
            y2={pad.top + plotH}
            stroke="rgba(107, 122, 255, 0.55)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
        )}

        {/* Interactive Points & X-axis Labels */}
        {points.map((pt) => {
          const isActive = pt.idx === activeIdx;
          const showLabel =
            n <= 10 || pt.idx === 0 || pt.idx === n - 1 || pt.idx % Math.ceil(n / 7) === 0;

          return (
            <g
              key={pt.item.id || pt.item.label || pt.idx}
              onMouseEnter={() => setSelectedIdx(pt.idx)}
              onClick={() => setSelectedIdx(pt.idx)}
              className="cursor-pointer"
            >
              <rect
                x={Math.max(pad.left, pt.x - colW / 2)}
                y={pad.top - 10}
                width={colW}
                height={plotH + 38}
                fill="transparent"
              />

              {isActive ? (
                <g>
                  <circle cx={pt.x} cy={pt.y} r="10" fill="#5264FF" opacity="0.28" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5.5"
                    fill="#FFFFFF"
                    stroke="#5264FF"
                    strokeWidth="2.8"
                  />
                </g>
              ) : (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="3"
                  fill="#6B7AFF"
                  opacity="0.7"
                />
              )}

              {(showLabel || isActive) && (
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  className={`text-[10px] ${
                    isActive ? 'fill-white font-bold' : 'fill-[#94A3B8] font-medium'
                  }`}
                >
                  {pt.item.shortLabel || pt.item.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Floating Midnight-Indigo Tooltip Card */}
        {activeItem && (
          <g transform={`translate(${tooltipX}, ${tooltipY})`} className="pointer-events-none">
            <rect
              x="0"
              y="0"
              width={tooltipW}
              height={tooltipH}
              rx="14"
              fill="#1E2542"
              stroke="rgba(107, 122, 255, 0.55)"
              strokeWidth="1"
            />
            <text x="12" y="19" className="fill-white text-[13px] font-bold">
              {activeItem.value >= 100000
                ? formatCompactINR(activeItem.value)
                : formatINR(activeItem.value)}
            </text>
            <text x="12" y="34" className="fill-[#94A3B8] text-[10px] font-medium">
              {activeItem.label} · {valueLabel}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
