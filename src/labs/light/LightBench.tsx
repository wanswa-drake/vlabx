import { useRef } from 'react';
import { useLight, type LightKind } from './lightStore';
import { LENS_D_CM, OBJECT_H_CM, RAIL_CM, thinLens } from './optics';

const VIEW_W = 1200;
const VIEW_H = 640;
const X0 = 60;        // x of the 0 cm mark
const PX = 11;        // pixels per cm, same in both directions so ray diagrams are to scale
const AXIS_Y = 300;   // height of the optical axis
const RAIL_Y = 500;   // top of the rail
const SCREEN_H_CM = 9;
const INSET = { x: 930, y: 20, w: 240, h: 200 };
const INSET_SCALE = 2;

const xpx = (cm: number) => X0 + cm * PX;
const lensHalf = (LENS_D_CM * PX) / 2;
const arrowH = OBJECT_H_CM * PX;
const rodEnd: Record<LightKind, number> = { object: 45, lens: lensHalf, screen: (SCREEN_H_CM * PX) / 2 };
const names: Record<LightKind, string> = { object: 'Object', lens: 'Lens', screen: 'Screen' };

function Arrow({ color }: { color: string }) {
  return (
    <g stroke={color} fill={color}>
      <line x1={0} y1={0} x2={0} y2={-(arrowH - 8)} strokeWidth={3} vectorEffect="non-scaling-stroke" />
      <polygon points={`0,${-arrowH} -5,${-(arrowH - 8)} 5,${-(arrowH - 8)}`} stroke="none" />
    </g>
  );
}

export function LightBench() {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ kind: LightKind; off: number } | null>(null);

  const positions = useLight((s) => s.positions);
  const focalLength = useLight((s) => s.focalLength);
  const showRays = useLight((s) => s.showRays);
  const move = useLight((s) => s.move);

  const rawCm = (clientX: number) => {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return 0;
    const p = new DOMPoint(clientX, 0).matrixTransform(ctm.inverse());
    return (p.x - X0) / PX;
  };

  const f = focalLength * 100; // cm
  const xo = positions.object;
  const xl = positions.lens;
  const xs = positions.screen;

  // Where does the lens form an image?
  const u = xo !== undefined && xl !== undefined ? xl - xo : 0;
  const image = u > 0 ? thinLens(u, f) : null;

  // Is there a sharp (or blurred) image on the screen?
  let sigmaPx = 0;
  let onScreen = false;
  if (image && image.kind === 'real' && xl !== undefined && xs !== undefined && xs > xl) {
    const blurDiamCm = (LENS_D_CM * Math.abs(xs - (xl + image.v))) / image.v;
    sigmaPx = (blurDiamCm * PX) / 2.5;
    onScreen = true;
  }
  const blurStd = Math.min(sigmaPx * INSET_SCALE, 40);

  // Guide rays (only when the real image lies on the rail)
  const rayGeom =
    showRays && image && image.kind === 'real' && xo !== undefined && xl !== undefined &&
    xl + image.v <= RAIL_CM
      ? {
          xO: xpx(xo),
          xL: xpx(xl),
          xI: xpx(xl + image.v),
          yTip: AXIS_Y - arrowH,
          yImg: AXIS_Y - image.m * arrowH,
          m: image.m,
        }
      : null;

  const winX = INSET.x + 8;
  const winY = INSET.y + 28;
  const winW = INSET.w - 16;
  const winH = INSET.h - 36;

  return (
    <svg ref={svgRef} className="bench-svg" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      <defs>
        <clipPath id="screenClip">
          <rect x={winX} y={winY} width={winW} height={winH} />
        </clipPath>
        <filter
          id="screenBlur" filterUnits="userSpaceOnUse"
          x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h}
        >
          <feGaussianBlur stdDeviation={blurStd} />
        </filter>
      </defs>

      {/* Optical axis */}
      <line
        x1={xpx(0)} y1={AXIS_Y} x2={xpx(RAIL_CM)} y2={AXIS_Y}
        stroke="#cbd5e1" strokeWidth={1.5} strokeDasharray="8 6"
      />

      {/* Rail and scale */}
      <rect
        x={xpx(0) - 12} y={RAIL_Y} width={RAIL_CM * PX + 24} height={48}
        rx={4} fill="#e2e8f0" stroke="#94a3b8"
      />
      {Array.from({ length: RAIL_CM + 1 }, (_, i) => {
        const len = i % 10 === 0 ? 18 : i % 5 === 0 ? 12 : 7;
        return (
          <line
            key={i} x1={xpx(i)} y1={RAIL_Y} x2={xpx(i)} y2={RAIL_Y + len}
            stroke="#475569" strokeWidth={i % 10 === 0 ? 1.5 : 1}
          />
        );
      })}
      {Array.from({ length: RAIL_CM / 10 + 1 }, (_, k) => (
        <text key={k} x={xpx(k * 10)} y={RAIL_Y + 38} fontSize={13} textAnchor="middle" fill="#334155">
          {k * 10}
        </text>
      ))}
      <text x={X0} y={RAIL_Y + 72} fontSize={13} fill="#64748b">Scale in centimetres</text>

      {/* Focal points (guide) */}
      {showRays && xl !== undefined &&
        [-1, 1].map((sign) => {
          const fx = xl + sign * f;
          if (fx < 0 || fx > RAIL_CM) return null;
          return (
            <g key={sign}>
              <circle cx={xpx(fx)} cy={AXIS_Y} r={4} fill="#0369a1" />
              <text x={xpx(fx)} y={AXIS_Y + 20} fontSize={12} textAnchor="middle" fill="#0369a1">F</text>
            </g>
          );
        })}

      {/* Guide rays */}
      {rayGeom && (
        <g fill="none" stroke="#ef4444" strokeWidth={1.5} strokeOpacity={0.75}>
          {[rayGeom.yTip, AXIS_Y, rayGeom.yImg].map(
            (yL, i) =>
              Math.abs(yL - AXIS_Y) <= lensHalf + 0.5 && (
                <polyline
                  key={i}
                  points={`${rayGeom.xO},${rayGeom.yTip} ${rayGeom.xL},${yL} ${rayGeom.xI},${rayGeom.yImg}`}
                />
              )
          )}
          <g transform={`translate(${rayGeom.xI} ${AXIS_Y}) scale(${rayGeom.m})`} opacity={0.55}>
            <Arrow color="#ef4444" />
          </g>
        </g>
      )}

      {/* Apparatus on carriers */}
      {(['object', 'lens', 'screen'] as LightKind[]).map((kind) => {
        const cm = positions[kind];
        if (cm === undefined) return null;
        return (
          <g
            key={kind}
            transform={`translate(${xpx(cm)} 0)`}
            style={{ cursor: 'ew-resize' }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = { kind, off: rawCm(e.clientX) - cm };
            }}
            onPointerMove={(e) => {
              const d = dragRef.current;
              if (!d || d.kind !== kind) return;
              move(kind, rawCm(e.clientX) - d.off);
            }}
            onPointerUp={() => { dragRef.current = null; }}
            onPointerCancel={() => { dragRef.current = null; }}
          >
            <rect x={-26} y={AXIS_Y - 60} width={52} height={RAIL_Y + 25 - (AXIS_Y - 60)} fill="transparent" />
            <rect x={-13} y={RAIL_Y - 14} width={26} height={14} rx={2} fill="#78716c" />
            <line x1={0} y1={RAIL_Y - 14} x2={0} y2={AXIS_Y + rodEnd[kind]} stroke="#78716c" strokeWidth={4} />

            {kind === 'object' && (
              <>
                <rect
                  x={-8} y={AXIS_Y - 45} width={16} height={90}
                  fill="#fde047" fillOpacity={0.3} stroke="#a16207" strokeWidth={2}
                />
                <g transform={`translate(0 ${AXIS_Y})`}><Arrow color="#ea580c" /></g>
              </>
            )}
            {kind === 'lens' && (
              <ellipse
                cx={0} cy={AXIS_Y} rx={7} ry={lensHalf}
                fill="#bae6fd" fillOpacity={0.6} stroke="#0369a1" strokeWidth={2}
              />
            )}
            {kind === 'screen' && (
              <rect
                x={-3} y={AXIS_Y - (SCREEN_H_CM * PX) / 2} width={6} height={SCREEN_H_CM * PX}
                fill="#fff" stroke="#64748b" strokeWidth={2}
              />
            )}

            {/* Index mark: read the position where this line meets the scale */}
            <line x1={0} y1={RAIL_Y - 14} x2={0} y2={RAIL_Y + 24} stroke="#dc2626" strokeWidth={1.5} />
            <text x={0} y={AXIS_Y - 70} fontSize={13} textAnchor="middle" fill="#475569">{names[kind]}</text>
          </g>
        );
      })}

      {/* What the screen shows, seen from the lens side */}
      {xs !== undefined && (
        <g>
          <rect
            x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h}
            rx={10} fill="#f8fafc" stroke="#cbd5e1"
          />
          <text x={INSET.x + INSET.w / 2} y={INSET.y + 19} fontSize={13} textAnchor="middle" fill="#475569">
            What the screen shows
          </text>
          <rect x={winX} y={winY} width={winW} height={winH} fill="#fff" stroke="#94a3b8" />
          {onScreen && image && (
            <g clipPath="url(#screenClip)">
              <g filter="url(#screenBlur)" opacity={Math.max(0.12, 1 / (1 + sigmaPx * 0.4))}>
                <g
                  transform={`translate(${winX + winW / 2} ${winY + winH / 2}) scale(${
                    Math.max(-30, Math.min(30, image.m)) * INSET_SCALE
                  })`}
                >
                  <Arrow color="#ea580c" />
                </g>
              </g>
            </g>
          )}
        </g>
      )}

      {Object.keys(positions).length === 0 && (
        <text x={VIEW_W / 2} y={AXIS_Y} textAnchor="middle" fontSize={22} fill="#a8a29e">
          The optical bench is empty. Pick apparatus from the shelf.
        </text>
      )}
    </svg>
  );
}