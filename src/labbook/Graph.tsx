import { niceAxis, type Fit } from './stats';

interface Point { x: number; y: number; }

interface Props {
  points: Point[];
  xLabel: string;
  yLabel: string;
  includeZero: boolean;
  fit: Fit | null;
}

const W = 640;
const H = 460;
const ML = 74;
const MR = 24;
const MT = 20;
const MB = 62;

const tickText = (t: number) => String(Number(t.toPrecision(6)));

export function Graph({ points, xLabel, yLabel, includeZero, fit }: Props) {
  let xlo = 0;
  let xhi = 1;
  let ylo = 0;
  let yhi = 1;
  if (points.length > 0) {
    xlo = Math.min(...points.map((p) => p.x));
    xhi = Math.max(...points.map((p) => p.x));
    ylo = Math.min(...points.map((p) => p.y));
    yhi = Math.max(...points.map((p) => p.y));
  }
  if (includeZero) {
    xlo = Math.min(xlo, 0);
    xhi = Math.max(xhi, 0);
    ylo = Math.min(ylo, 0);
    yhi = Math.max(yhi, 0);
  }
  const xa = niceAxis(xlo, xhi);
  const ya = niceAxis(ylo, yhi);

  const plotW = W - ML - MR;
  const plotH = H - MT - MB;
  const sx = (x: number) => ML + ((x - xa.min) / (xa.max - xa.min)) * plotW;
  const sy = (y: number) => MT + plotH - ((y - ya.min) / (ya.max - ya.min)) * plotH;

  return (
    <svg className="graph-svg" viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <clipPath id="plotClip">
          <rect x={ML} y={MT} width={plotW} height={plotH} />
        </clipPath>
      </defs>

      {/* Grid and tick labels */}
      {xa.ticks.map((t) => (
        <g key={`x${t}`}>
          <line x1={sx(t)} y1={MT} x2={sx(t)} y2={MT + plotH} stroke="#e2e8f0" />
          <text x={sx(t)} y={MT + plotH + 20} fontSize={13} textAnchor="middle" fill="#334155">
            {tickText(t)}
          </text>
        </g>
      ))}
      {ya.ticks.map((t) => (
        <g key={`y${t}`}>
          <line x1={ML} y1={sy(t)} x2={ML + plotW} y2={sy(t)} stroke="#e2e8f0" />
          <text x={ML - 8} y={sy(t) + 4} fontSize={13} textAnchor="end" fill="#334155">
            {tickText(t)}
          </text>
        </g>
      ))}

      {/* Axes */}
      <rect x={ML} y={MT} width={plotW} height={plotH} fill="none" stroke="#1f2937" strokeWidth={1.5} />

      {/* Axis titles */}
      <text x={ML + plotW / 2} y={H - 14} fontSize={15} textAnchor="middle" fill="#0f172a">
        {xLabel}
      </text>
      <text
        transform={`translate(20 ${MT + plotH / 2}) rotate(-90)`}
        fontSize={15} textAnchor="middle" fill="#0f172a"
      >
        {yLabel}
      </text>

      {/* Best-fit line */}
      {fit && (
        <line
          x1={sx(xa.min)} y1={sy(fit.slope * xa.min + fit.intercept)}
          x2={sx(xa.max)} y2={sy(fit.slope * xa.max + fit.intercept)}
          stroke="#2563eb" strokeWidth={2} clipPath="url(#plotClip)"
        />
      )}

      {/* Points drawn as crosses, as in a school graph */}
      {points.map((p, i) => {
        const cx = sx(p.x);
        const cy = sy(p.y);
        return (
          <path
            key={i}
            d={`M ${cx - 5} ${cy - 5} L ${cx + 5} ${cy + 5} M ${cx - 5} ${cy + 5} L ${cx + 5} ${cy - 5}`}
            stroke="#dc2626" strokeWidth={2} fill="none"
          />
        );
      })}
    </svg>
  );
}