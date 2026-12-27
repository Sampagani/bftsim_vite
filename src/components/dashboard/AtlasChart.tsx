import {
  Courbe,
  type CourbeAnnotation,
  type CourbePoint,
  type CourbeSeries,
  type CourbeThreshold,
} from '../ui/courbe';

export type ChartSeries = Omit<CourbeSeries, 'points'> & {
  points: CourbePoint[];
};

interface AtlasChartProps {
  title: string;
  subtitle?: string;
  summary?: string;
  series: ChartSeries[];
  xUnit?: string;
  xLabel?: string;
  yUnit?: string;
  scaleMode?: 'auto' | 'zero' | 'tight';
  threshold?: CourbeThreshold;
  annotations?: CourbeAnnotation[];
  source?: string;
  updatedAt?: string;
  height?: number;
  yDecimals?: number;
  yDomain?: [number, number];
  compact?: boolean;
  showTableToggle?: boolean;
}

/**
 * Thin compatibility wrapper delegating directly to the canonical SVG/Canvas Courbe component.
 */
export function AtlasChart(props: AtlasChartProps) {
  return <Courbe {...props} />;
}
