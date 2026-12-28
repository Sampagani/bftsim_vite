import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Table2, ChevronDown, ChevronUp } from 'lucide-react';
import { formatFrNumber } from '../../data/biofloc';

export type MarkerShape = 'circle' | 'square' | 'diamond' | 'triangle';

export interface CourbePoint {
  x: number;
  y: number | null;
  /** Optional confidence/uncertainty interval for sampled or forecasted data */
  low?: number | null;
  high?: number | null;
}

export interface CourbeSeries {
  id: string;
  /** Short reinforcement code for color-blind safety (e.g., A, B, C, D) */
  code?: string;
  label: string;
  unit: string;
  color: string;
  dashed?: boolean;
  dashArray?: string;
  shape?: MarkerShape;
  fillArea?: boolean;
  decimals?: number;
  points: CourbePoint[];
}

export interface CourbeAnnotation {
  x: number;
  label: string;
  color?: string;
}

export interface CourbeThreshold {
  value: number;
  label: string;
  color: string;
}

export interface CourbeProps {
  /** Clear question answered by this chart */
  title: string;
  subtitle?: string;
  /** Short plain-French takeaway summary for screen readers & 5-second scanning */
  summary?: string;
  series: CourbeSeries[];
  xUnit?: string;
  xLabel?: string;
  yUnit?: string;
  /** 'zero' enforces a baseline at 0; 'tight' zooms around variation; 'auto' decides honestly */
  scaleMode?: 'auto' | 'zero' | 'tight';
  threshold?: CourbeThreshold;
  annotations?: CourbeAnnotation[];
  /** Explicit data provenance & update timestamp (rule 9) */
  source?: string;
  updatedAt?: string;
  height?: number;
  yDecimals?: number;
  /** Optional fixed Y domain (useful for honest multi-panel comparisons) */
  yDomain?: [number, number];
  /** Show compact inline styling for stacked sparkline panels */
  compact?: boolean;
  /** Allow toggling an accessible tabular data view */
  showTableToggle?: boolean;
}

const DEFAULT_DASH_PATTERNS = [undefined, '6 4', '2 3', '10 3 2 3'];
const DEFAULT_SHAPES: MarkerShape[] = ['circle', 'square', 'diamond', 'triangle'];
const DEFAULT_CODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const CANVAS_THRESHOLD = 10_000;
const TABLE_MAX_ROWS = 250;

/** Resolve CSS custom properties like var(--bft-lagon) so Canvas 2D accepts them */
function resolveCssColor(color: string, style: CSSStyleDeclaration): string {
  const trimmed = color.trim();
  const match = trimmed.match(/^var\((--[^,\s)]+)(?:,\s*([^)]+))?\)$/);
  if (!match) return trimmed;
  const resolved = style.getPropertyValue(match[1]).trim();
  return resolved || (match[2]?.trim() ?? '#1F7A74');
}

/** Pick minimal decimal precision so adjacent Y ticks never display identical rounded labels */
function computeTickDecimals(ticks: number[], baseDecimals: number): number {
  let dec = Math.max(0, baseDecimals);
  while (dec < 3 && ticks.length > 1) {
    const formatted = ticks.map((v) => formatFrNumber(v, dec));
    if (new Set(formatted).size === formatted.length) return dec;
    dec += 1;
  }
  return dec;
}

/** Compute non-overlapping label positions for vertical event annotations */
function layoutAnnotations(
  annotations: CourbeAnnotation[],
  mapX: (x: number) => number,
  padL: number,
  padR: number,
  measuredWidth: number,
  padT: number
) {
  const placed: { x: number; lane: number; alignRight: boolean; ann: CourbeAnnotation }[] = [];
  const sorted = [...annotations].sort((a, b) => mapX(a.x) - mapX(b.x));
  const laneRightEdges: number[] = [];

  for (const ann of sorted) {
    const rawX = mapX(ann.x);
    const clampedX = Math.max(padL, Math.min(measuredWidth - padR, rawX));
    const estWidth = Math.min(160, Math.max(44, ann.label.length * 6.2));
    const alignRight = clampedX + estWidth + 6 > measuredWidth - padR;
    const leftEdge = alignRight ? Math.max(padL, clampedX - estWidth - 5) : clampedX + 5;
    const rightEdge = alignRight ? clampedX - 5 : Math.min(measuredWidth - padR, clampedX + estWidth + 5);

    let lane = 0;
    while (lane < laneRightEdges.length && leftEdge < laneRightEdges[lane] + 8) {
      lane += 1;
    }
    laneRightEdges[lane] = rightEdge;
    placed.push({ x: clampedX, lane, alignRight, ann });
  }

  return {
    items: placed,
    extraTop: Math.max(0, (laneRightEdges.length - 1) * 14),
    baseLabelY: Math.max(11, padT - 6),
  };
}

function MarkerGlyph({
  shape,
  cx,
  cy,
  r,
  color,
  filled = false,
}: {
  shape: MarkerShape;
  cx: number;
  cy: number;
  r: number;
  color: string;
  filled?: boolean;
}) {
  const fill = filled ? color : 'var(--bft-surface)';
  if (shape === 'square') {
    return (
      <rect
        x={cx - r}
        y={cy - r}
        width={r * 2}
        height={r * 2}
        rx={1}
        fill={fill}
        stroke={color}
        strokeWidth={2}
      />
    );
  }
  if (shape === 'diamond') {
    const pts = `${cx},${cy - r * 1.25} ${cx + r * 1.25},${cy} ${cx},${cy + r * 1.25} ${cx - r * 1.25},${cy}`;
    return <polygon points={pts} fill={fill} stroke={color} strokeWidth={2} />;
  }
  if (shape === 'triangle') {
    const pts = `${cx},${cy - r * 1.2} ${cx + r * 1.15},${cy + r * 0.9} ${cx - r * 1.15},${cy + r * 0.9}`;
    return <polygon points={pts} fill={fill} stroke={color} strokeWidth={2} />;
  }
  return <circle cx={cx} cy={cy} r={r} fill={fill} stroke={color} strokeWidth={2} />;
}

/**
 * Custom zero-dependency flat SVG / Canvas chart component ("Marée vivante / Station de mesure").
 * Supports:
 * - Responsive container measurement (redraws ticks for 390 / 580 / 1024 / 1440px)
 * - Automatic Canvas rendering beyond 10,000 data points
 * - Missing values (null gaps), single points, empty sets, negative values, long labels
 * - Confidence bands, event annotations, safety thresholds
 * - Color-blind-safe reinforcement (codes A-D, dashes, shapes)
 * - Keyboard navigation, aria-live readout, expandable data table
 */
export function Courbe({
  title,
  subtitle,
  summary,
  series,
  xUnit = 'J',
  xLabel = 'Jour',
  yUnit,
  scaleMode = 'auto',
  threshold,
  annotations = [],
  source = 'Modèle BFTSim',
  updatedAt = 'Mis à jour à l’instant',
  height = 236,
  yDecimals = 0,
  yDomain,
  compact = false,
  showTableToggle = true,
}: CourbeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(compact ? 420 : 680);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [themeRevision, setThemeRevision] = useState(0);
  const summaryId = useId();
  const titleId = useId();

  // Responsive width observer so SVG redraws cleanly instead of shrinking text
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 120) {
        setMeasuredWidth(Math.round(w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-draw Canvas when dark / sunlight classes change on <html>
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(() => setThemeRevision((r) => r + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  const isMobile = measuredWidth < 460;
  const isTablet = measuredWidth >= 460 && measuredWidth < 720;
  const effectiveHeight = compact ? Math.min(height, 128) : isMobile ? Math.max(196, height - 24) : height;

  // Limit visibly rendered series to 7 per chart rule
  const visibleSeries = useMemo(() => series.slice(0, 7), [series]);
  const totalPoints = useMemo(
    () => visibleSeries.reduce((acc, s) => acc + s.points.length, 0),
    [visibleSeries]
  );
  const useCanvas = totalPoints > CANVAS_THRESHOLD;

  // Lightweight signature that changes ONLY when plotted data or series set changes
  // (stays identical on mount, resize, theme toggle, hover, keyboard cursor, or table toggle)
  const dataSignature = useMemo(() => {
    return visibleSeries
      .map((s) => {
        const len = s.points.length;
        const first = len > 0 ? s.points[0].y ?? 'n' : 'e';
        const last = len > 0 ? s.points[len - 1].y ?? 'n' : 'e';
        let sum = 0;
        for (let i = 0; i < len; i += Math.max(1, Math.floor(len / 32))) {
          const v = s.points[i].y;
          if (v !== null && Number.isFinite(v)) sum += v;
        }
        return `${s.id}:${len}:${first}:${last}:${sum.toFixed(2)}`;
      })
      .join('|');
  }, [visibleSeries]);

  const prevSigRef = useRef<string | null>(null);
  const [changeSeq, setChangeSeq] = useState(0);

  useEffect(() => {
    if (prevSigRef.current === null) {
      prevSigRef.current = dataSignature;
      return;
    }
    if (prevSigRef.current !== dataSignature) {
      prevSigRef.current = dataSignature;
      setChangeSeq((n) => n + 1);
    }
  }, [dataSignature]);

  // Web Animations API fade/lift for Canvas path when data actually changes
  useEffect(() => {
    if (!useCanvas || changeSeq === 0) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    canvas.animate(
      [
        { opacity: 0.25, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 200, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' }
    );
  }, [useCanvas, changeSeq]);

  // Pre-indexed point maps per series for O(1) cursor & table lookup
  const pointMaps = useMemo(() => {
    return visibleSeries.map((s) => {
      const m = new Map<number, CourbePoint>();
      for (const p of s.points) m.set(p.x, p);
      return m;
    });
  }, [visibleSeries]);

  // Unified sorted X axis values across all series
  const allXValues = useMemo(() => {
    const uniq = new Set<number>();
    for (const s of visibleSeries) {
      for (const p of s.points) uniq.add(p.x);
    }
    return Array.from(uniq).sort((a, b) => a - b);
  }, [visibleSeries]);

  // Valid numeric Y values including uncertainty bands & thresholds
  const domain = useMemo(() => {
    const validY: number[] = [];
    for (const s of visibleSeries) {
      for (const p of s.points) {
        if (p.y !== null && Number.isFinite(p.y)) validY.push(p.y);
        if (p.low !== null && p.low !== undefined && Number.isFinite(p.low)) validY.push(p.low);
        if (p.high !== null && p.high !== undefined && Number.isFinite(p.high)) validY.push(p.high);
      }
    }
    if (threshold && Number.isFinite(threshold.value)) {
      validY.push(threshold.value);
    }

    const minX = allXValues.length ? allXValues[0] : 0;
    const maxX = allXValues.length ? allXValues[allXValues.length - 1] : 1;

    if (yDomain) {
      return {
        minX,
        maxX,
        minY: yDomain[0],
        maxY: yDomain[1] === yDomain[0] ? yDomain[0] + 1 : yDomain[1],
        hasData: validY.length > 0,
      };
    }

    if (validY.length === 0) {
      return { minX, maxX, minY: 0, maxY: 1, hasData: false };
    }

    const rawMin = Math.min(...validY);
    const rawMax = Math.max(...validY);
    const span = rawMax - rawMin;

    let minY: number;
    let maxY: number;

    if (rawMin < 0) {
      // Honest handling of negative values: never clamp negatives to 0
      const pad = span === 0 ? Math.max(1, Math.abs(rawMax) * 0.15) : span * 0.12;
      minY = rawMin - pad;
      maxY = rawMax + pad;
    } else if (scaleMode === 'zero') {
      minY = 0;
      maxY = rawMax === 0 ? 1 : rawMax * 1.12;
    } else if (scaleMode === 'tight') {
      const pad = span === 0 ? Math.max(0.2, rawMax * 0.08) : span * 0.16;
      minY = Math.max(0, rawMin - pad);
      maxY = rawMax + pad;
    } else {
      // Auto: start at zero when data spans downward near zero; tighten gently if far from 0
      if (rawMin < rawMax * 0.45) {
        minY = 0;
        maxY = rawMax === 0 ? 1 : rawMax * 1.12;
      } else {
        const pad = span === 0 ? Math.max(0.5, rawMax * 0.1) : span * 0.15;
        minY = Math.max(0, rawMin - pad);
        maxY = rawMax + pad;
      }
    }

    if (maxY <= minY) maxY = minY + 1;
    return { minX, maxX, minY, maxY, hasData: true };
  }, [visibleSeries, threshold, allXValues, scaleMode, yDomain]);

  // Adaptive tick density based on measured width
  const xTickCount = compact ? 3 : isMobile ? 3 : isTablet ? 4 : 5;
  const yTickCount = compact ? 3 : isMobile ? 4 : 5;

  const yTicks = useMemo(() => {
    return Array.from({ length: yTickCount }, (_, i) => {
      const t = i / Math.max(1, yTickCount - 1);
      return domain.minY + (domain.maxY - domain.minY) * t;
    });
  }, [domain.minY, domain.maxY, yTickCount]);

  const effectiveYDecimals = useMemo(
    () => computeTickDecimals(yTicks, yDecimals),
    [yTicks, yDecimals]
  );

  // Dynamic chart padding derived from widest formatted tick label (zero clipping inside overflow-hidden)
  const widestTickChars = useMemo(() => {
    const labelLen = yUnit && !compact ? yUnit.length : 0;
    return Math.max(
      labelLen,
      ...yTicks.map((v) => formatFrNumber(v, effectiveYDecimals).length)
    );
  }, [yTicks, effectiveYDecimals, yUnit, compact]);

  const padL = Math.min(82, Math.max(compact ? 38 : 44, widestTickChars * 6.5 + 14));
  const padR = compact ? 14 : 18;
  const basePadT = annotations.length > 0 ? 32 : yUnit && !compact ? 22 : 16;
  const padB = compact ? 24 : 30;

  const mapX = (x: number) => {
    const plotW = Math.max(60, measuredWidth - padL - padR);
    if (domain.maxX === domain.minX) return padL + plotW / 2;
    return padL + ((x - domain.minX) / (domain.maxX - domain.minX)) * plotW;
  };

  const annotationLayout = useMemo(
    () => layoutAnnotations(annotations, mapX, padL, padR, measuredWidth, basePadT),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [annotations, measuredWidth, padL, padR, basePadT, domain.minX, domain.maxX]
  );

  const padT = basePadT + annotationLayout.extraTop;
  const plotW = Math.max(60, measuredWidth - padL - padR);
  const plotH = Math.max(48, effectiveHeight - padT - padB);

  const mapY = (y: number) => {
    return padT + plotH - ((y - domain.minY) / Math.max(0.0001, domain.maxY - domain.minY)) * plotH;
  };

  const xTicks = useMemo(() => {
    if (allXValues.length === 0) return [];
    if (allXValues.length === 1) return [allXValues[0]];
    const stepCount = Math.min(xTickCount - 1, allXValues.length - 1);
    const vals: number[] = [];
    for (let i = 0; i <= stepCount; i++) {
      const idx = Math.round((i / Math.max(1, stepCount)) * (allXValues.length - 1));
      const v = allXValues[idx];
      if (!vals.includes(v)) vals.push(v);
    }
    return vals;
  }, [allXValues, xTickCount]);

  // Fast theme-aware Canvas drawing path when points exceed 10,000
  useEffect(() => {
    if (!useCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = measuredWidth * dpr;
    canvas.height = effectiveHeight * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, measuredWidth, effectiveHeight);

    const style = getComputedStyle(document.documentElement);
    const gridColor = style.getPropertyValue('--bft-grid').trim() || '#E4DDD0';
    const faintInk = style.getPropertyValue('--bft-ink-faint').trim() || '#6D6A5E';
    const softInk = style.getPropertyValue('--bft-ink-soft').trim() || '#4A483E';

    ctx.font = '10px "DM Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle';

    // Horizontal grid + Y ticks
    for (const val of yTicks) {
      const y = mapY(val);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(measuredWidth - padR, y);
      ctx.stroke();

      ctx.fillStyle = faintInk;
      ctx.textAlign = 'right';
      ctx.fillText(formatFrNumber(val, effectiveYDecimals), padL - 8, y);
    }

    if (yUnit && !compact) {
      ctx.fillStyle = softInk;
      ctx.textAlign = 'right';
      ctx.fillText(yUnit, padL - 8, Math.max(9, padT - 10));
    }

    // Zero baseline if negative values exist
    if (domain.minY < 0 && domain.maxY > 0) {
      ctx.strokeStyle = faintInk;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, mapY(0));
      ctx.lineTo(measuredWidth - padR, mapY(0));
      ctx.stroke();
    }

    // X ticks
    ctx.fillStyle = faintInk;
    ctx.textBaseline = 'bottom';
    xTicks.forEach((xVal, i) => {
      ctx.textAlign = i === 0 ? 'left' : i === xTicks.length - 1 ? 'right' : 'center';
      ctx.fillText(`${xUnit}${xVal}`, mapX(xVal), effectiveHeight - 4);
    });

    // Threshold line
    if (threshold) {
      const ty = mapY(threshold.value);
      ctx.save();
      ctx.strokeStyle = resolveCssColor(threshold.color, style);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, ty);
      ctx.lineTo(measuredWidth - padR, ty);
      ctx.stroke();
      ctx.restore();
    }

    // Data series (broken cleanly across null gaps, resolved CSS vars, dashed codes)
    visibleSeries.forEach((s, idx) => {
      const dash =
        s.dashArray ??
        (s.dashed
          ? '6 4'
          : DEFAULT_DASH_PATTERNS[visibleSeries.length > 1 ? idx % DEFAULT_DASH_PATTERNS.length : 0]);
      ctx.save();
      ctx.strokeStyle = resolveCssColor(s.color, style);
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (dash) {
        ctx.setLineDash(dash.split(/\s+/).map(Number).filter((n) => !Number.isNaN(n)));
      }
      ctx.beginPath();
      let started = false;
      for (const p of s.points) {
        if (p.y === null || !Number.isFinite(p.y)) {
          started = false;
          continue;
        }
        const px = mapX(p.x);
        const py = mapY(p.y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    });

    // Active vertical cursor rule on Canvas
    if (activeIdx !== null && allXValues[activeIdx] !== undefined) {
      const cx = mapX(allXValues[activeIdx]);
      ctx.save();
      ctx.strokeStyle = style.getPropertyValue('--bft-hairline-strong').trim() || '#C2BAAB';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, padT);
      ctx.lineTo(cx, padT + plotH);
      ctx.stroke();
      ctx.restore();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useCanvas, measuredWidth, effectiveHeight, visibleSeries, yTicks, xTicks, domain, themeRevision, threshold, activeIdx, effectiveYDecimals]);

  const safeActiveIdx =
    activeIdx !== null && activeIdx >= 0 && activeIdx < allXValues.length ? activeIdx : null;
  const activeX = safeActiveIdx !== null ? allXValues[safeActiveIdx] : null;

  const findPointAtX = (seriesIndex: number, xVal: number) =>
    pointMaps[seriesIndex]?.get(xVal) ?? null;

  const updateCursorFromClientX = (clientX: number, target: HTMLDivElement) => {
    if (allXValues.length === 0) return;
    const rect = target.getBoundingClientRect();
    const relX = clientX - rect.left;
    const ratio = (relX - padL) / plotW;
    if (ratio < -0.04 || ratio > 1.04) {
      setActiveIdx(null);
      return;
    }
    const targetX = domain.minX + Math.max(0, Math.min(1, ratio)) * (domain.maxX - domain.minX);
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < allXValues.length; i++) {
      const d = Math.abs(allXValues[i] - targetX);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    setActiveIdx(best);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    updateCursorFromClientX(e.clientX, e.currentTarget);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    updateCursorFromClientX(e.clientX, e.currentTarget);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (allXValues.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx((prev) => (prev === null ? 0 : Math.min(allXValues.length - 1, prev + 1)));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx((prev) =>
        prev === null ? allXValues.length - 1 : Math.max(0, prev - 1)
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIdx(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIdx(allXValues.length - 1);
    } else if (e.key === 'Escape') {
      setActiveIdx(null);
    }
  };

  // Build segmented SVG paths cleanly respecting null gaps
  const buildSegments = (pts: CourbePoint[]) => {
    const segments: CourbePoint[][] = [];
    let current: CourbePoint[] = [];
    for (const p of pts) {
      if (p.y === null || !Number.isFinite(p.y)) {
        if (current.length > 0) {
          segments.push(current);
          current = [];
        }
      } else {
        current.push(p);
      }
    }
    if (current.length > 0) segments.push(current);
    return segments;
  };

  // Compute confidence band polygon paths per segment
  const buildBandPath = (seg: CourbePoint[]) => {
    const hasBand = seg.some(
      (p) =>
        p.low !== null &&
        p.low !== undefined &&
        p.high !== null &&
        p.high !== undefined &&
        Number.isFinite(p.low) &&
        Number.isFinite(p.high)
    );
    if (!hasBand || seg.length < 2) return null;
    const upper = seg.map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY((p.high ?? p.y ?? 0)).toFixed(1)}`
    );
    const lower = [...seg]
      .reverse()
      .map((p) => `L ${mapX(p.x).toFixed(1)} ${mapY((p.low ?? p.y ?? 0)).toFixed(1)}`);
    return `${upper.join(' ')} ${lower.join(' ')} Z`;
  };

  const isMulti = visibleSeries.length > 1;
  const zeroLineVisible = domain.minY < 0 && domain.maxY > 0;

  return (
    <figure className="flex flex-col gap-3 min-w-0 w-full" aria-labelledby={titleId}>
      {/* Title (question) + inline reinforced legend */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <figcaption
            id={titleId}
            className={`font-headline font-semibold text-ink leading-snug text-balance ${
              compact ? 'text-sm' : 'text-base'
            }`}
          >
            {title}
          </figcaption>
          {subtitle && (
            <p className="text-xs text-ink-soft mt-0.5 leading-snug">{subtitle}</p>
          )}
        </div>

        {visibleSeries.length > 0 && !compact && (
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-ink-soft shrink-0">
            {visibleSeries.map((s, idx) => {
              const code = s.code ?? (isMulti ? DEFAULT_CODES[idx % DEFAULT_CODES.length] : undefined);
              const dash = s.dashArray ?? (s.dashed ? '5 3' : DEFAULT_DASH_PATTERNS[isMulti ? idx % DEFAULT_DASH_PATTERNS.length : 0]);
              return (
                <span key={s.id} className="inline-flex items-center gap-1.5 max-w-[200px]">
                  <svg width="20" height="10" className="shrink-0" aria-hidden="true">
                    <line
                      x1="1"
                      y1="5"
                      x2="19"
                      y2="5"
                      stroke={s.color}
                      strokeWidth="2.5"
                      strokeDasharray={dash}
                      strokeLinecap="round"
                    />
                  </svg>
                  {code && (
                    <span className="font-mono text-[12px] font-semibold text-ink">
                      {code}
                    </span>
                  )}
                  <span className="truncate" title={s.label}>
                    {s.label}
                  </span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Flat SVG / Canvas stage — zero box border, zero shadow, zero chartjunk */}
      <div
        ref={containerRef}
        tabIndex={domain.hasData ? 0 : undefined}
        role="group"
        aria-label={`Graphique interactif : ${title}`}
        aria-describedby={summary ? summaryId : undefined}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerLeave={() => setActiveIdx(null)}
        onKeyDown={handleKeyDown}
        className="relative w-full min-w-0 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-biofloc focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded-lg overflow-hidden"
      >
        {!domain.hasData ? (
          <div
            className="w-full flex items-center justify-center text-sm text-ink-soft bg-surface-muted/50 rounded-xl px-4 text-center"
            style={{ height: effectiveHeight }}
          >
            Aucune donnée disponible pour cette période.
          </div>
        ) : useCanvas ? (
          <canvas
            ref={canvasRef}
            style={{ width: measuredWidth, height: effectiveHeight }}
            className="block w-full"
          />
        ) : (
          <svg
            width={measuredWidth}
            height={effectiveHeight}
            viewBox={`0 0 ${measuredWidth} ${effectiveHeight}`}
            className="block w-full select-none overflow-hidden"
            role="img"
            aria-label={summary ? `${title}. ${summary}` : title}
          >
            {/* Subtle horizontal grid & Y ticks */}
            {yTicks.map((val, i) => {
              const y = mapY(val);
              return (
                <g key={`yt-${i}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={measuredWidth - padR}
                    y2={y}
                    stroke="var(--bft-grid)"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="font-mono text-[12px]"
                    fill="var(--bft-ink-faint)"
                  >
                    {formatFrNumber(val, effectiveYDecimals)}
                  </text>
                </g>
              );
            })}

            {/* Unit caption on top-left axis (well separated from annotations) */}
            {yUnit && !compact && (
              <text
                x={padL - 8}
                y={12}
                textAnchor="end"
                className="font-mono text-[12px] font-medium"
                fill="var(--bft-ink-soft)"
              >
                {yUnit}
              </text>
            )}

            {/* Explicit zero line when negatives are present */}
            {zeroLineVisible && (
              <line
                x1={padL}
                y1={mapY(0)}
                x2={measuredWidth - padR}
                y2={mapY(0)}
                stroke="var(--bft-ink-faint)"
                strokeWidth="1.2"
              />
            )}

            {/* X ticks (adaptive density) */}
            {xTicks.map((xVal, i) => (
              <text
                key={`xt-${i}`}
                x={mapX(xVal)}
                y={effectiveHeight - 8}
                textAnchor={
                  i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'
                }
                className="font-mono text-[12px]"
                fill="var(--bft-ink-faint)"
              >
                {xUnit}
                {xVal}
              </text>
            ))}

            {/* Notable event annotations (staggered lanes, clamped horizontally) */}
            {annotationLayout.items.map(({ x: ax, lane, alignRight, ann }, idx) => {
              const color = ann.color ?? 'var(--bft-ink-faint)';
              return (
                <g key={`ann-${idx}`}>
                  <line
                    x1={ax}
                    y1={padT}
                    x2={ax}
                    y2={padT + plotH}
                    stroke={color}
                    strokeWidth="1"
                    strokeDasharray="2 3"
                    opacity="0.7"
                  />
                  <circle cx={ax} cy={padT} r="2.5" fill={color} />
                  <text
                    x={alignRight ? Math.max(padL, ax - 5) : Math.min(measuredWidth - padR, ax + 5)}
                    y={Math.max(11, padT - 7 - lane * 14)}
                    textAnchor={alignRight ? 'end' : 'start'}
                    className="font-mono text-[12px]"
                    fill={color}
                  >
                    {ann.label}
                  </text>
                </g>
              );
            })}

            {/* Threshold reference line */}
            {threshold && (
              <g>
                <line
                  x1={padL}
                  y1={mapY(threshold.value)}
                  x2={measuredWidth - padR}
                  y2={mapY(threshold.value)}
                  stroke={threshold.color}
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                <text
                  x={measuredWidth - padR - 2}
                  y={
                    mapY(threshold.value) > padT + 14
                      ? mapY(threshold.value) - 5
                      : mapY(threshold.value) + 12
                  }
                  textAnchor="end"
                  className="font-mono text-[12px] font-medium"
                  fill={threshold.color}
                >
                  {threshold.label}
                </text>
              </g>
            )}

            {/* Flat uncertainty / confidence bands (animate strictly on real data change) */}
            <g
              key={`bands-${changeSeq}`}
              className={changeSeq > 0 ? 'bft-chart-update' : undefined}
            >
              {visibleSeries.map((s) =>
                buildSegments(s.points).map((seg, si) => {
                  const band = buildBandPath(seg);
                  if (!band) return null;
                  return (
                    <path
                      key={`band-${s.id}-${si}`}
                      d={band}
                      fill={s.color}
                      opacity="0.12"
                    />
                  );
                })
              )}
            </g>

            {/* Subtle flat area fill (single-series or requested) */}
            <g
              key={`areas-${changeSeq}`}
              className={changeSeq > 0 ? 'bft-chart-update' : undefined}
            >
              {visibleSeries
                .filter((s) => s.fillArea && !isMulti)
                .map((s) =>
                  buildSegments(s.points).map((seg, si) => {
                    if (seg.length < 2) return null;
                    const line = seg
                      .map(
                        (p, i) =>
                          `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y as number).toFixed(1)}`
                      )
                      .join(' ');
                    const baseY = mapY(zeroLineVisible ? 0 : domain.minY);
                    const area = `${line} L ${mapX(seg[seg.length - 1].x).toFixed(1)} ${baseY.toFixed(1)} L ${mapX(seg[0].x).toFixed(1)} ${baseY.toFixed(1)} Z`;
                    return (
                      <path
                        key={`area-${s.id}-${si}`}
                        d={area}
                        fill={s.color}
                        opacity="0.09"
                      />
                    );
                  })
                )}
            </g>

            {/* Data lines (broken cleanly across null gaps; stagger <= 30ms strictly on data change) */}
            {visibleSeries.map((s, idx) => {
              const dash =
                s.dashArray ??
                (s.dashed
                  ? '6 4'
                  : DEFAULT_DASH_PATTERNS[isMulti ? idx % DEFAULT_DASH_PATTERNS.length : 0]);
              const shape =
                s.shape ?? DEFAULT_SHAPES[isMulti ? idx % DEFAULT_SHAPES.length : 0];
              const staggerMs = Math.min(idx, 6) * 30;

              return (
                <g
                  key={`ser-${s.id}-${changeSeq}`}
                  className={changeSeq > 0 ? 'bft-chart-update' : undefined}
                  style={changeSeq > 0 && staggerMs > 0 ? { animationDelay: `${staggerMs}ms` } : undefined}
                >
                  {buildSegments(s.points).map((seg, si) => {
                    if (seg.length === 1) {
                      const pt = seg[0];
                      return (
                        <MarkerGlyph
                          key={`solo-${s.id}-${si}`}
                          shape={shape}
                          cx={mapX(pt.x)}
                          cy={mapY(pt.y as number)}
                          r={4.5}
                          color={s.color}
                          filled
                        />
                      );
                    }
                    const d = seg
                      .map(
                        (p, i) =>
                          `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y as number).toFixed(1)}`
                      )
                      .join(' ');
                    return (
                      <path
                        key={`path-${s.id}-${si}`}
                        d={d}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={compact ? 2.2 : 2.4}
                        strokeDasharray={dash}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}

                  {/* Final endpoint marker for quick 5-second scanning */}
                  {(() => {
                    const valid = s.points.filter((p) => p.y !== null && Number.isFinite(p.y));
                    const last = valid[valid.length - 1];
                    if (!last || activeX !== null) return null;
                    return (
                      <MarkerGlyph
                        shape={shape}
                        cx={mapX(last.x)}
                        cy={mapY(last.y as number)}
                        r={compact ? 3 : 3.5}
                        color={s.color}
                      />
                    );
                  })()}
                </g>
              );
            })}

            {/* Active keyboard/pointer vertical rule & shaped markers */}
            {activeX !== null && (
              <g>
                <line
                  x1={mapX(activeX)}
                  y1={padT}
                  x2={mapX(activeX)}
                  y2={padT + plotH}
                  stroke="var(--bft-hairline-strong)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                {visibleSeries.map((s, idx) => {
                  const pt = findPointAtX(idx, activeX);
                  if (!pt || pt.y === null || !Number.isFinite(pt.y)) return null;
                  const shape =
                    s.shape ?? DEFAULT_SHAPES[isMulti ? idx % DEFAULT_SHAPES.length : 0];
                  return (
                    <MarkerGlyph
                      key={`act-${s.id}`}
                      shape={shape}
                      cx={mapX(pt.x)}
                      cy={mapY(pt.y)}
                      r={4.5}
                      color={s.color}
                    />
                  );
                })}
              </g>
            )}
          </svg>
        )}
      </div>

      {/* Aria-live readout strip (never overlaps curves; usable via keyboard arrows) */}
      {domain.hasData && (
        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 border-t border-hairline text-xs font-mono tabular-nums min-h-[26px]"
        >
          <span className="text-ink-faint">
            {activeX !== null
              ? `${xLabel} ${activeX}`
              : isMobile
                ? 'Touchez la courbe'
                : 'Survolez ou utilisez ← →'}
          </span>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            {visibleSeries.map((s, idx) => {
              const valid = s.points.filter((p) => p.y !== null && Number.isFinite(p.y));
              const pt =
                activeX !== null
                  ? findPointAtX(idx, activeX)
                  : valid[valid.length - 1] ?? null;
              const code = s.code ?? (isMulti ? DEFAULT_CODES[idx % DEFAULT_CODES.length] : undefined);
              return (
                <span key={`rd-${s.id}`} className="inline-flex items-center gap-1.5 text-ink">
                  <span
                    className="w-2 h-2 rounded-xs inline-block shrink-0"
                    style={{ backgroundColor: s.color }}
                    aria-hidden="true"
                  />
                  {code && <span className="text-[12px] font-semibold text-ink-soft">{code}</span>}
                  <span>
                    {pt && pt.y !== null
                      ? `${formatFrNumber(pt.y, s.decimals ?? effectiveYDecimals)}${s.unit ? ` ${s.unit}` : ''}`
                      : '—'}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Text summary + source & update footer + optional data table */}
      {!compact && (
        <div className="flex flex-col gap-2">
          {summary && (
            <p id={summaryId} className="text-xs text-ink-soft leading-relaxed">
              {summary}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-faint">
            <span className="font-mono">
              Source : {source} · {updatedAt}
              {useCanvas ? ' · Rendu Canvas (>10 000 pts)' : ''}
            </span>
            {showTableToggle && domain.hasData && (
              <button
                type="button"
                onClick={() => setTableOpen((o) => !o)}
                className="min-h-[44px] inline-flex items-center gap-1 text-sm font-medium text-biofloc hover:underline whitespace-nowrap"
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tableOpen ? 'Masquer le tableau' : 'Données en tableau'}</span>
                {tableOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {tableOpen && domain.hasData && (
            <div className="overflow-x-auto border-t border-hairline pt-2 mt-1">
              <table className="w-full text-left border-collapse text-xs font-mono tabular-nums min-w-[320px]">
                <thead>
                  <tr className="border-b border-hairline text-ink-faint">
                    <th className="py-2 pr-3 font-medium">{xLabel}</th>
                    {visibleSeries.map((s, idx) => (
                      <th key={`th-${s.id}`} className="py-2 px-2 font-medium text-right whitespace-nowrap">
                        {isMulti ? `${s.code ?? DEFAULT_CODES[idx % DEFAULT_CODES.length]} · ` : ''}
                        {s.label}
                        {s.unit ? ` (${s.unit})` : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/60">
                  {allXValues.slice(0, TABLE_MAX_ROWS).map((xVal) => (
                    <tr key={`tr-${xVal}`}>
                      <td className="py-1.5 pr-3 text-ink-soft">
                        {xUnit}
                        {xVal}
                      </td>
                      {visibleSeries.map((s, sIdx) => {
                        const pt = findPointAtX(sIdx, xVal);
                        return (
                          <td key={`td-${s.id}-${xVal}`} className="py-1.5 px-2 text-right text-ink">
                            {pt && pt.y !== null
                              ? formatFrNumber(pt.y, s.decimals ?? effectiveYDecimals)
                              : '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {allXValues.length > TABLE_MAX_ROWS && (
                <p className="font-mono text-[12px] text-ink-faint pt-2">
                  Affichage limité aux {TABLE_MAX_ROWS} premières lignes sur {formatFrNumber(allXValues.length)}.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </figure>
  );
}

export interface BarItem {
  id: string;
  code?: string;
  label: string;
  value: number;
  valueLabel: string;
  color: string;
}

interface BarresHorizontalesProps {
  title: string;
  subtitle?: string;
  totalLabel?: string;
  items: BarItem[];
  /** Explicit maximum for honest zero-based comparison */
  maxValue?: number;
  source?: string;
  updatedAt?: string;
}

/**
 * Flat, zero-based horizontal categorical bars (Rule 2 & 4).
 * Replaces ambiguous pies/progress strips with honest comparable lengths.
 */
export function BarresHorizontales({
  title,
  subtitle,
  totalLabel,
  items,
  maxValue,
  source = 'Modèle BFTSim',
  updatedAt = 'Mis à jour à l’instant',
}: BarresHorizontalesProps) {
  const hasNegatives = items.some((i) => i.value < 0);
  const maxAbs = Math.max(0.001, ...items.map((i) => Math.abs(i.value)), maxValue ?? 0);
  const safeMax = Math.max(
    0.001,
    hasNegatives ? maxAbs : (maxValue ?? Math.max(...items.map((i) => Math.max(0, i.value)), 1))
  );

  return (
    <figure className="flex flex-col gap-4 w-full min-w-0">
      <div>
        <figcaption className="font-headline font-semibold text-base text-ink leading-snug text-balance">
          {title}
        </figcaption>
        {subtitle && <p className="text-xs text-ink-soft mt-0.5">{subtitle}</p>}
      </div>

      {totalLabel && (
        <p className="font-mono text-sm font-medium text-biofloc tabular-nums pb-3 border-b border-hairline">
          {totalLabel}
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-xs text-ink-soft py-4">Aucune catégorie à afficher.</p>
      ) : (
        <div className="flex flex-col gap-3.5" role="list">
          {items.map((item, idx) => {
            const code = item.code ?? DEFAULT_CODES[idx % DEFAULT_CODES.length];
            const ratio = Math.min(1, Math.abs(item.value) / safeMax);

            return (
              <div key={item.id} role="listitem" className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="text-ink min-w-0 break-words leading-snug">
                    <span className="font-mono font-semibold text-ink-soft mr-1.5">
                      {code}
                    </span>
                    {item.label}
                  </span>
                  <span className="font-mono font-medium text-ink tabular-nums shrink-0 text-right">
                    {item.valueLabel}
                  </span>
                </div>
                {hasNegatives ? (
                  <div className="relative w-full h-2.5 bg-surface-muted overflow-hidden rounded-xs">
                    <span
                      className="absolute top-0 bottom-0 left-1/2 w-px bg-ink-faint"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-0 bottom-0 w-1/2 rounded-xs bft-bar-transition"
                      style={{
                        backgroundColor: item.color,
                        left: item.value >= 0 ? '50%' : '0%',
                        transformOrigin: item.value >= 0 ? 'left center' : 'right center',
                        transform: `scaleX(${item.value !== 0 ? Math.max(0.02, ratio) : 0})`,
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-2.5 bg-surface-muted overflow-hidden rounded-xs">
                    <div
                      className="w-full h-full rounded-xs bft-bar-transition"
                      style={{
                        backgroundColor: item.color,
                        transformOrigin: 'left center',
                        transform: `scaleX(${item.value !== 0 ? Math.max(0.02, ratio) : 0})`,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
          <div className="flex justify-between font-mono text-[12px] text-ink-faint pt-1 border-t border-hairline/60">
            {hasNegatives ? (
              <>
                <span>−{formatFrNumber(safeMax, safeMax < 10 ? 1 : 0)}</span>
                <span>0</span>
                <span>+{formatFrNumber(safeMax, safeMax < 10 ? 1 : 0)}</span>
              </>
            ) : (
              <>
                <span>Axe à 0</span>
                <span>{formatFrNumber(safeMax, safeMax < 10 ? 1 : 0)} max</span>
              </>
            )}
          </div>
        </div>
      )}

      <p className="font-mono text-[12px] text-ink-faint">
        Source : {source} · {updatedAt}
      </p>
    </figure>
  );
}
