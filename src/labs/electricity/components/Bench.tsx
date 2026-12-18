import { solveCircuit } from '../solver';
import { useEffect, useRef, useState } from 'react';
import { CATALOG, type ComponentType } from '../catalog';
import { useBench, type PortRef } from '../benchStore';
import { ComponentShape } from './ComponentShape';
import { BENCH_W, BENCH_H, GRID, clamp, snap } from '../bench-utils';
import { componentLabel, findPortAt, portPosition, wirePath, type Point } from '../geometry';

interface Draft { from: PortRef; start: Point; x: number; y: number; }

export function Bench() {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    id: string; dx: number; dy: number; sx: number; sy: number; moved: boolean;
  } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  const {
    components, wires, selectedId,
    addComponent, moveComponent, toggleSwitch, addWire, select, removeSelected,
  } = useBench();
  const result = solveCircuit(components, wires);

  const toBenchPoint = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  // Delete key removes the selected item (but not while typing in a box)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [removeSelected]);

  const hoverPort = draft ? findPortAt(components, draft.x, draft.y) : null;

  return (
    <svg
      ref={svgRef}
      className="bench-svg"
      viewBox={`0 0 ${BENCH_W} ${BENCH_H}`}
      onPointerDown={() => select(null)}
      onPointerMove={(e) => {
        if (!draft) return;
        const p = toBenchPoint(e.clientX, e.clientY);
        setDraft({ ...draft, x: p.x, y: p.y });
      }}
      onPointerUp={(e) => {
        if (!draft) return;
        const p = toBenchPoint(e.clientX, e.clientY);
        const target = findPortAt(components, p.x, p.y);
        if (target) addWire(draft.from, target);
        setDraft(null);
      }}
      onPointerCancel={() => setDraft(null)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData('application/vlabx') as ComponentType;
        const def = CATALOG[type];
        if (!def) return;
        const p = toBenchPoint(e.clientX, e.clientY);
        addComponent(
          type,
          clamp(snap(p.x - def.width / 2), 0, BENCH_W - def.width),
          clamp(snap(p.y - def.height / 2), 0, BENCH_H - def.height)
        );
      }}
    >
      <defs>
        <pattern id="grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <path d={`M ${GRID} 0 L 0 0 0 ${GRID}`} fill="none" stroke="#e7e5e4" strokeWidth={1} />
        </pattern>
      </defs>
      <rect width={BENCH_W} height={BENCH_H} fill="#fafaf9" />
      <rect width={BENCH_W} height={BENCH_H} fill="url(#grid)" />

      {components.length === 0 && (
        <text x={BENCH_W / 2} y={BENCH_H / 2} textAnchor="middle" fontSize={22} fill="#a8a29e">
          Your bench is empty. Pick apparatus from the shelf.
        </text>
      )}

      {/* Layer 1: apparatus */}
      {components.map((c) => {
        const def = CATALOG[c.type];
        const selected = c.id === selectedId;
        const res = result.byId[c.id];
           const shapeState = {
          closed: c.closed,
          blown: c.blown,
          glow: res?.glow,
          needle: res?.fraction,
          slide: c.type === 'slidewire' ? c.values.position / c.values.length : undefined,
        };
        return (
          <g
            key={c.id}
            className="placed"
            transform={`translate(${c.x} ${c.y})`}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              const p = toBenchPoint(e.clientX, e.clientY);
              dragRef.current = {
                id: c.id, dx: p.x - c.x, dy: p.y - c.y,
                sx: e.clientX, sy: e.clientY, moved: false,
              };
              select(c.id);
            }}
            onPointerMove={(e) => {
              const d = dragRef.current;
              if (!d || d.id !== c.id) return;
              if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
              d.moved = true;
              const p = toBenchPoint(e.clientX, e.clientY);
              moveComponent(
                c.id,
                clamp(snap(p.x - d.dx), 0, BENCH_W - def.width),
                clamp(snap(p.y - d.dy), 0, BENCH_H - def.height)
              );
            }}
            onPointerUp={() => {
              const d = dragRef.current;
              // A click (no dragging) on a switch opens or closes it
              if (d && d.id === c.id && !d.moved && c.type === 'switch') toggleSwitch(c.id);
              dragRef.current = null;
            }}
            onPointerCancel={() => { dragRef.current = null; }}
          >
            <rect width={def.width} height={def.height} fill="transparent" />
            {selected && (
              <rect
                x={-8} y={-8} width={def.width + 16} height={def.height + 16}
                rx={6} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="5 4"
              />
            )}
            <ComponentShape type={c.type} state={shapeState} />
            <text x={def.width / 2} y={def.height + 22} textAnchor="middle" fontSize={15} fill="#44403c">
              {componentLabel(c, res)}
            </text>
          </g>
        );
      })}

      {/* Layer 2: wires */}
      {wires.map((w) => {
        const fc = components.find((c) => c.id === w.from.componentId);
        const tc = components.find((c) => c.id === w.to.componentId);
        if (!fc || !tc) return null;
        const a = portPosition(fc, w.from.portId);
        const b = portPosition(tc, w.to.portId);
        if (!a || !b) return null;
        const d = wirePath(a, b);
        return (
          <g
            key={w.id}
            className="wire"
            onPointerDown={(e) => { e.stopPropagation(); select(w.id); }}
          >
            <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
            {w.id === selectedId && (
              <path d={d} fill="none" stroke="#93c5fd" strokeWidth={10} strokeLinecap="round" />
            )}
            <path d={d} fill="none" stroke={w.color} strokeWidth={4} strokeLinecap="round" />
          </g>
        );
      })}

      {/* Wire being drawn */}
      {draft && (
        <path
          className="draft-wire"
          d={wirePath(draft.start, { x: draft.x, y: draft.y })}
          fill="none" stroke="#f59e0b" strokeWidth={3} strokeDasharray="6 5"
        />
      )}

      {/* Layer 3: terminals, on top so you can always start a wire from them */}
      {components.flatMap((c) =>
        CATALOG[c.type].ports.map((p) => {
          const cx = c.x + p.x;
          const cy = c.y + p.y;
          const isTarget =
            hoverPort && hoverPort.componentId === c.id && hoverPort.portId === p.id;
          return (
            <g
              key={`${c.id}-${p.id}`}
              className="port-group"
              onPointerDown={(e) => {
                e.stopPropagation();
                svgRef.current?.setPointerCapture(e.pointerId);
                setDraft({
                  from: { componentId: c.id, portId: p.id },
                  start: { x: cx, y: cy }, x: cx, y: cy,
                });
              }}
            >
              <circle cx={cx} cy={cy} r={14} fill="transparent" />
              <circle cx={cx} cy={cy} r={5} className={isTarget ? 'port target' : 'port'} />
            </g>
          );
        })
      )}
    </svg>
  );
}