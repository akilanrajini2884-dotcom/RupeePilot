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
    pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(idx).toFixed(1)} ${yScale(p[key]).toFixed(1)}`).join(' ');

  const buildAreaPath = (pts, key) => {
    if (!pts.length) return '';
    return `${buildLinePath(pts, key)} L ${xScale(pts.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xScale(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;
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
        <div className="flex flex-wrap items-center gap-4 text-xs text-rp-muted font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#5264FF] inline-block" />
            Simulated Plan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#4ADE80] inline-block" />
            Flat 0% Step-Up
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t border-dashed border-rp-muted inline-block" />
            Total Invested
          </span>
        </div>

        {activeSim && activeBase && (
          <div className="text-xs bg-rp-alt border border-rp-borderStrong rounded-full px-3.5 py-1 flex flex-wrap items-center gap-3 shadow-soft">
            <span className="font-bold text-rp-text">{activeSim.label}:</span>
            <span className="text-[#6B7AFF] font-bold">{formatCompactINR(activeSim.corpus)}</span>
            <span className="text-rp-green font-semibold">Base {formatCompactINR(activeBase.corpus)}</span>
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none" role="img" aria-label="Wealth projection comparison chart">
        <defs>
          <linearGradient id="simGradIndigo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5264FF" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#5264FF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((val, idx) => {
          const y = yScale(val);
          return (
            <g key={idx}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="var(--rp-grid)" strokeDasharray={idx === 0 ? undefined : '4 4'} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" style={{ fill: 'var(--rp-muted)' }} className="text-[11px]">
                {val === 0 ? '₹0' : formatCompactINR(val, { decimals: 1 })}
              </text>
            </g>
          );
        })}

        <path d={simArea} fill="url(#simGradIndigo)" />
        <path d={investedLine} fill="none" style={{ stroke: 'var(--rp-muted)' }} strokeWidth="1.75" strokeDasharray="5 5" opacity="0.7" />
        <path d={baseLine} fill="none" stroke="#4ADE80" strokeWidth="2.25" opacity="0.92" />
        <path d={simLine} fill="none" stroke="#5264FF" strokeWidth="5.2" strokeLinecap="round" opacity="0.28" />
        <path d={simLine} fill="none" stroke="#6B7AFF" strokeWidth="2.6" strokeLinecap="round" />

        {activeSim && (
          <g>
            <line x1={xScale(activeIdx)} x2={xScale(activeIdx)} y1={pad.top} y2={pad.top + plotH} stroke="var(--rp-border-strong)" strokeDasharray="3 3" />
            <circle cx={xScale(activeIdx)} cy={yScale(activeBase.corpus)} r={4.5} fill="#4ADE80" stroke="var(--rp-surface)" strokeWidth="2" />
            <circle cx={xScale(activeIdx)} cy={yScale(activeSim.corpus)} r={9} fill="#5264FF" opacity="0.25" />
            <circle cx={xScale(activeIdx)} cy={yScale(activeSim.corpus)} r={5.5} fill="#FFFFFF" stroke="#5264FF" strokeWidth="2.5" />
          </g>
        )}

        {simulatedPoints.map((pt, idx) => {
          const x = xScale(idx);
          const colW = plotW / Math.max(n - 1, 1);
          const showLabel = n <= 12 || idx === 0 || idx === n - 1 || idx % Math.ceil(n / 8) === 0;
          return (
            <g key={pt.year} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
              <rect x={x - colW / 2} y={pad.top} width={colW} height={plotH} fill="transparent" />
              {showLabel && (
                <text x={x} y={height - 10} textAnchor="middle" style={{ fill: activeIdx === idx ? 'var(--rp-text)' : 'var(--rp-muted)' }} className={`text-[11px] ${activeIdx === idx ? 'font-bold' : ''}`}>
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
