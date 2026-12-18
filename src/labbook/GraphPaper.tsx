import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { usePaper, type Tool } from './paperStore';
import type { Column } from './labbookStore';
import type { CellValue } from './table';
import {
  H_SMALL, W_SMALL, bestScale, deriveScale, lineV, mark, readTriangle, scaleMarks,
  type AxisPlan, type Line, type Pt,
} from './paper';

const SM = 6; // pixels per small square
const ML = 70;
const MT = 30;
const MR = 16;
const MB = 60;
const PW = W_SMALL * SM;
const PH = H_SMALL * SM;
const VW = ML + PW + MR;
const VH = MT + PH + MB;

const px = (u: number) => ML + u * SM;
const py = (v: number) => MT + (H_SMALL - v) * SM;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const fmt = (v: number) => String(Number(v.toPrecision(6)));
const num = (t: string) => (t.trim() === '' ? NaN : Number(t.trim().replace(',', '.')));

const TOOLS: { id: Tool; label: string }[] = [
  { id: 'xaxis', label: '1. Draw x axis' },
  { id: 'yaxis', label: '2. Draw y axis' },
  { id: 'scale', label: '3. Edit scale numbers' },
  { id: 'plot', label: '4. Plot points' },
  { id: 'line', label: '5. Draw line' },
  { id: 'triangle', label: '6. Gradient triangle' },
];

const HELP: Record<Tool, string> = {
  xaxis: 'Click where the x axis starts, then where it ends. It snaps to the thick grid lines.',
  yaxis: 'Click where the y axis starts, then where it ends. It snaps to the thick grid lines.',
  scale: 'Click a number on an axis to change it, or click an axis at a thick grid line to add a number.',
  plot: 'Click on the paper to plot a point. It snaps to the nearest small square.',
  line: 'Click where your line starts, then where it ends. Then drag the blue ends to adjust it.',
  triangle: 'Click two places far apart along your line.',
};

interface Props {
  columns: Column[];
  table: CellValue[][];
}

export function GraphPaper({ columns, table }: Props) {
  const s = usePaper();
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<'a' | 'b' | null>(null);
  const [pending, setPending] = useState<Pt | null>(null);
  const [pendingTri, setPendingTri] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [note, setNote] = useState('');

  if (columns.length < 2) {
    return <p className="hint">Add at least two columns to the table to draw a graph.</p>;
  }

  const xCol = columns.find((c) => c.id === s.xColId) ?? columns[0];
  const yCol = columns.find((c) => c.id === s.yColId) ?? columns[1];
  const xi = columns.indexOf(xCol);
  const yi = columns.indexOf(yCol);

  // The readings the student has typed (used only for marking)
  const data: { x: number; y: number }[] = [];
  for (const vals of table) {
    const x = vals[xi]?.value;
    const y = vals[yi]?.value;
    if (x !== null && x !== undefined && y !== null && y !== undefined) data.push({ x, y });
  }

  // The scale comes from the numbers written on the axes
  const scale = deriveScale(s.marks);
  const line = s.line;
  const reading = scale && line && s.tri ? readTriangle(scale, line, s.tri) : null;

  // The scale method: the lowest and highest readings and the squares on the axes the student drew
  const xSquares = s.xAxis ? Math.floor((s.xAxis.u2 - s.xAxis.u1) / 10 + 1e-9) : 0;
  const ySquares = s.yAxis ? Math.floor((s.yAxis.v2 - s.yAxis.v1) / 10 + 1e-9) : 0;
  const planX = xSquares > 0 ? bestScale(num(s.xLow), num(s.xHigh), xSquares, s.fromZero) : null;
  const planY = ySquares > 0 ? bestScale(num(s.yLow), num(s.yHigh), ySquares, s.fromZero) : null;

  const triGeom = (() => {
    if (!line || !s.tri) return null;
    const v1 = lineV(line, s.tri.u1);
    const v2 = lineV(line, s.tri.u2);
    if (v1 === null || v2 === null) return null;
    if (v1 < 0 || v1 > H_SMALL || v2 < 0 || v2 > H_SMALL) return null;
    return { p: { u: s.tri.u1, v: v1 }, q: { u: s.tri.u2, v: v2 }, r: { u: s.tri.u2, v: v1 } };
  })();

  const result = s.checked
    ? mark({
        xCol: { name: xCol.name, unit: xCol.unit },
        yCol: { name: yCol.name, unit: yCol.unit },
        xTitle: s.xTitle, yTitle: s.yTitle, graphTitle: s.graphTitle,
        xAxis: s.xAxis, yAxis: s.yAxis, marks: s.marks, data,
        points: s.points, line: s.line, tri: s.tri,
        answer: s.answer, answerUnit: s.answerUnit, intercept: s.intercept,
      })
    : null;

  const toPaper = (clientX: number, clientY: number): Pt | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const u = (p.x - ML) / SM;
    const v = H_SMALL - (p.y - MT) / SM;
    if (u < -2 || u > W_SMALL + 2 || v < -2 || v > H_SMALL + 2) return null;
    return { u: clamp(u, 0, W_SMALL), v: clamp(v, 0, H_SMALL) };
  };

  const setTool = (tool: Tool) => {
    s.patch({ tool, checked: s.checked });
    setPending(null);
    setPendingTri(null);
    setEditing(null);
    setNote('');
  };

  const setMarkText = (i: number, text: string) =>
    s.patch({ marks: s.marks.map((m, j) => (j === i ? { ...m, text } : m)) });

  const removeMark = (i: number) => {
    s.patch({ marks: s.marks.filter((_, j) => j !== i) });
    setEditing(null);
  };

  const finishMark = () => {
    if (editing !== null) {
      const m = s.marks[editing];
      if (m && m.text.trim() === '') {
        removeMark(editing);
        return;
      }
    }
    setEditing(null);
  };

  // Writes the numbers on the axes, using the scale that the method gave
  const applyScale = () => {
    if (!s.xAxis || !s.yAxis) {
      setNote('Draw both axes first (tools 1 and 2).');
      return;
    }
    if (!planX || !planY) {
      setNote('Type the lowest and the highest reading for each axis. The highest must be bigger than the lowest.');
      return;
    }
    s.patch({ marks: [...scaleMarks('x', s.xAxis.u1, planX), ...scaleMarks('y', s.yAxis.v1, planY)] });
    setEditing(null);
    setNote('The scale is written on your axes. Use tool 3 to change any number.');
  };

  const onPaperDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const pos = toPaper(e.clientX, e.clientY);
    if (!pos) return;
    const whole = { u: Math.round(pos.u), v: Math.round(pos.v) };
    const thick = { u: Math.round(pos.u / 10) * 10, v: Math.round(pos.v / 10) * 10 };

    // Drawing an axis: click the start, then the end (the axes follow the thick grid lines)
    if (s.tool === 'xaxis' || s.tool === 'yaxis') {
      if (!pending) {
        setPending(thick);
        setNote(s.tool === 'xaxis' ? 'Now click where the x axis should end.' : 'Now click where the y axis should end.');
        return;
      }
      if (s.tool === 'xaxis') {
        const u1 = Math.min(pending.u, thick.u);
        const u2 = Math.max(pending.u, thick.u);
        if (u2 - u1 < 10) {
          setNote('The axis is too short. Click further along.');
          return;
        }
        s.patch({ xAxis: { u1, u2, v: pending.v } });
      } else {
        const v1 = Math.min(pending.v, thick.v);
        const v2 = Math.max(pending.v, thick.v);
        if (v2 - v1 < 10) {
          setNote('The axis is too short. Click further along.');
          return;
        }
        s.patch({ yAxis: { v1, v2, u: pending.u } });
      }
      setPending(null);
      setNote('');
      return;
    }

    // Editing the scale: click an axis at a thick grid line, then type the number
    if (s.tool === 'scale') {
      const near: { axis: 'x' | 'y'; dist: number }[] = [];
      if (s.xAxis && pos.u >= s.xAxis.u1 - 4 && pos.u <= s.xAxis.u2 + 4) {
        near.push({ axis: 'x', dist: Math.abs(pos.v - s.xAxis.v) });
      }
      if (s.yAxis && pos.v >= s.yAxis.v1 - 4 && pos.v <= s.yAxis.v2 + 4) {
        near.push({ axis: 'y', dist: Math.abs(pos.u - s.yAxis.u) });
      }
      near.sort((p, q) => p.dist - q.dist);
      const hit = near[0];
      if (!hit || hit.dist > 8) {
        setNote(
          !s.xAxis && !s.yAxis
            ? 'Draw your axes first (tools 1 and 2).'
            : 'Click on one of your axes to write a number there.'
        );
        return;
      }
      const along = hit.axis === 'x' ? pos.u : pos.v;
      const at = Math.round(along / 10) * 10;
      const lo = hit.axis === 'x' ? (s.xAxis?.u1 ?? 0) : (s.yAxis?.v1 ?? 0);
      const hi = hit.axis === 'x' ? (s.xAxis?.u2 ?? 0) : (s.yAxis?.v2 ?? 0);
      if (at < lo - 0.5 || at > hi + 0.5) {
        setNote('Write the numbers at the thick grid lines along your axis.');
        return;
      }
      const idx = s.marks.findIndex((m) => m.axis === hit.axis && m.pos === at);
      if (idx >= 0) {
        setEditing(idx);
      } else {
        s.patch({ marks: [...s.marks, { axis: hit.axis, pos: at, text: '' }] });
        setEditing(s.marks.length);
      }
      setNote('');
      return;
    }

    if (s.tool === 'plot') {
      // Points snap to the nearest small-square corner, like a sharp pencil on graph paper
      s.patch({ points: [...s.points, whole] });
      setNote('');
      return;
    }

    if (s.tool === 'line') {
      if (line) {
        setNote('Your line is drawn. Drag its blue ends to adjust it, or clear the line to start again.');
        return;
      }
      const q = { u: Math.round(pos.u * 2) / 2, v: Math.round(pos.v * 2) / 2 };
      if (!pending) {
        setPending(q);
        setNote('Now click where the other end of the line should be.');
      } else {
        s.patch({ line: { a: pending, b: q }, tri: null });
        setPending(null);
        setNote('Drag the blue ends until the line balances the points.');
      }
      return;
    }

    // Gradient triangle
    if (!line) {
      setNote('Draw your line of best fit first.');
      return;
    }
    const u = whole.u;
    const v = lineV(line, u);
    if (v === null || v < 0 || v > H_SMALL) {
      setNote('That position is not on your line, or it is off the paper. Click along your line.');
      return;
    }
    setNote('');
    if (pendingTri === null) {
      setPendingTri(u);
    } else if (pendingTri === u) {
      setNote('Choose a second point further along the line.');
    } else {
      s.patch({ tri: { u1: Math.min(pendingTri, u), u2: Math.max(pendingTri, u) } });
      setPendingTri(null);
    }
  };

  const moveEnd = (which: 'a' | 'b', pos: Pt) => {
    if (!line) return;
    const q = { u: Math.round(pos.u * 2) / 2, v: Math.round(pos.v * 2) / 2 };
    const next: Line = which === 'a' ? { a: q, b: line.b } : { a: line.a, b: q };
    s.patch({ line: next });
  };

  const unitText = (c: Column) => (c.unit ? ` ${c.unit}` : '');
  const editingMark = editing !== null ? s.marks[editing] : undefined;

  // The working of the scale method, shown step by step
  const working = (plan: AxisPlan | null, highText: string, name: string, unit: string) => {
    if (!plan) return null;
    const high = num(highText);
    return (
      <p className="method-line">
        <strong>{name}:</strong> ({fmt(high)} − {fmt(plan.rawFrom)}) ÷ {plan.squares} large squares = {fmt(plan.raw)}.
        Round up to a simple number: <strong>1 large square = {fmt(plan.step)}{unit && ` ${unit}`}</strong>.
        The axis starts at {fmt(plan.start)} and your readings cover {Math.round(plan.fill * 100)}% of it.
        {plan.fill < 0.5 && (
          <span className="col-hint"> The readings cover less than half the axis. Try drawing a longer axis, or untick “start at zero”.</span>
        )}
      </p>
    );
  };

  return (
    <div className="paper-wrap">
      <ol className="paper-steps">
        <li>Choose what goes on each axis and write the titles (quantity and unit).</li>
        <li>Draw the x axis (horizontal) and the y axis (vertical) along the thick grid lines.</li>
        <li>
          Work out your scale: type the lowest and the highest reading for each axis. The scale is
          worked out for you and written on the axes.
        </li>
        <li>Plot every reading from your table.</li>
        <li>Draw your line of best fit.</li>
        <li>Make a large gradient triangle on your line and calculate the gradient.</li>
      </ol>

      <div className="paper-box">
        <h3>Axes and titles</h3>
        <label className="small-label">Title of the graph</label>
        <input
          type="text" value={s.graphTitle} placeholder="e.g. Graph of V against I"
          onChange={(e) => s.patch({ graphTitle: e.target.value })}
        />
        <div className="paper-grid">
          <div>
            <label className="small-label">Y axis shows</label>
            <select value={yCol.id} onChange={(e) => s.patch({ yColId: e.target.value })}>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>{c.name || 'Unnamed column'}{unitText(c)}</option>
              ))}
            </select>
            <label className="small-label">Title of the y axis</label>
            <input
              type="text" value={s.yTitle} placeholder="quantity (unit)"
              onChange={(e) => s.patch({ yTitle: e.target.value })}
            />
          </div>
          <div>
            <label className="small-label">X axis shows</label>
            <select value={xCol.id} onChange={(e) => s.patch({ xColId: e.target.value })}>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>{c.name || 'Unnamed column'}{unitText(c)}</option>
              ))}
            </select>
            <label className="small-label">Title of the x axis</label>
            <input
              type="text" value={s.xTitle} placeholder="quantity (unit)"
              onChange={(e) => s.patch({ xTitle: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="tool-row">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            className={'tool-btn' + (s.tool === t.id ? ' active' : '')}
            onClick={() => setTool(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="tool-row">
        <button
          className="btn" disabled={!s.xAxis && !s.yAxis && s.marks.length === 0}
          onClick={() => { s.patch({ xAxis: null, yAxis: null, marks: [] }); setEditing(null); setPending(null); }}
        >
          Clear axes and scale
        </button>
        <button
          className="btn" disabled={s.points.length === 0}
          onClick={() => s.patch({ points: s.points.slice(0, -1) })}
        >
          Undo last point
        </button>
        <button className="btn" disabled={s.points.length === 0} onClick={() => s.patch({ points: [] })}>
          Clear points
        </button>
        <button
          className="btn" disabled={!s.line}
          onClick={() => { s.patch({ line: null, tri: null }); setPending(null); setPendingTri(null); }}
        >
          Clear line
        </button>
        <button className="btn" disabled={!s.tri} onClick={() => s.patch({ tri: null })}>
          Clear triangle
        </button>
      </div>

      <p className="paper-note">{note || HELP[s.tool]}</p>

      <div className="paper-box">
        <h3>Work out your scale</h3>
        <p className="hint">
          Type the lowest and the highest value of each quantity from your table. The scale is worked out by
          dividing the range by the number of large squares on your axis.
        </p>
        <div className="paper-grid">
          <div>
            <label className="small-label">x axis: lowest reading{unitText(xCol)}</label>
            <input type="text" inputMode="decimal" value={s.xLow} onChange={(e) => s.patch({ xLow: e.target.value })} />
            <label className="small-label">x axis: highest reading{unitText(xCol)}</label>
            <input type="text" inputMode="decimal" value={s.xHigh} onChange={(e) => s.patch({ xHigh: e.target.value })} />
          </div>
          <div>
            <label className="small-label">y axis: lowest reading{unitText(yCol)}</label>
            <input type="text" inputMode="decimal" value={s.yLow} onChange={(e) => s.patch({ yLow: e.target.value })} />
            <label className="small-label">y axis: highest reading{unitText(yCol)}</label>
            <input type="text" inputMode="decimal" value={s.yHigh} onChange={(e) => s.patch({ yHigh: e.target.value })} />
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={s.fromZero} onChange={(e) => s.patch({ fromZero: e.target.checked })} />
          Start each axis at zero
        </label>
        {!s.xAxis || !s.yAxis ? (
          <p className="hint">Draw both axes first, so the number of large squares is known.</p>
        ) : (
          <>
            {working(planX, s.xHigh, 'x axis', xCol.unit)}
            {working(planY, s.yHigh, 'y axis', yCol.unit)}
          </>
        )}
        <button className="btn primary" onClick={applyScale}>Write the scale on the axes</button>
      </div>

      {editingMark && editing !== null && (
        <div className="mark-entry">
          <label>Write the number for this mark on the {editingMark.axis} axis:</label>
          <input
            type="text" inputMode="decimal" autoFocus
            value={editingMark.text}
            onChange={(e) => setMarkText(editing, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') finishMark(); }}
          />
          <button className="btn" onClick={finishMark}>OK</button>
          <button className="btn" onClick={() => removeMark(editing)}>Remove this mark</button>
        </div>
      )}

      <svg
        ref={svgRef}
        className="paper-svg"
        viewBox={`0 0 ${VW} ${VH}`}
        onPointerDown={onPaperDown}
      >
        {/* Graph paper: small squares and large squares */}
        {Array.from({ length: W_SMALL + 1 }, (_, i) => (
          <line
            key={`gx${i}`} x1={px(i)} y1={py(0)} x2={px(i)} y2={py(H_SMALL)}
            stroke={i % 10 === 0 ? '#e59a9a' : '#f4d3d3'} strokeWidth={i % 10 === 0 ? 1 : 0.5}
          />
        ))}
        {Array.from({ length: H_SMALL + 1 }, (_, j) => (
          <line
            key={`gy${j}`} x1={px(0)} y1={py(j)} x2={px(W_SMALL)} y2={py(j)}
            stroke={j % 10 === 0 ? '#e59a9a' : '#f4d3d3'} strokeWidth={j % 10 === 0 ? 1 : 0.5}
          />
        ))}
        <rect x={px(0)} y={py(H_SMALL)} width={PW} height={PH} fill="none" stroke="#7f1d1d" strokeWidth={1.5} />

        {/* Titles written by the student */}
        <text x={ML + PW / 2} y={20} fontSize={15} fontWeight={700} textAnchor="middle" fill="#0f172a">
          {s.graphTitle}
        </text>
        <text x={ML + PW / 2} y={VH - 12} fontSize={15} textAnchor="middle" fill="#0f172a">{s.xTitle}</text>
        <text
          transform={`translate(18 ${MT + PH / 2}) rotate(-90)`}
          fontSize={15} textAnchor="middle" fill="#0f172a"
        >
          {s.yTitle}
        </text>

        {/* The axes the student drew */}
        {s.xAxis && (
          <line
            x1={px(s.xAxis.u1)} y1={py(s.xAxis.v)} x2={px(s.xAxis.u2)} y2={py(s.xAxis.v)}
            stroke="#111827" strokeWidth={2.5} strokeLinecap="round" pointerEvents="none"
          />
        )}
        {s.yAxis && (
          <line
            x1={px(s.yAxis.u)} y1={py(s.yAxis.v1)} x2={px(s.yAxis.u)} y2={py(s.yAxis.v2)}
            stroke="#111827" strokeWidth={2.5} strokeLinecap="round" pointerEvents="none"
          />
        )}

        {/* The scale numbers on the axes */}
        {s.marks.map((m, i) => {
          if (m.axis === 'x' && s.xAxis) {
            const x = px(m.pos);
            const y = py(s.xAxis.v);
            return (
              <g key={i} pointerEvents="none">
                <line x1={x} y1={y} x2={x} y2={y + 7} stroke="#111827" strokeWidth={2} />
                <text x={x} y={y + 22} fontSize={13} textAnchor="middle" fill="#111827">{m.text || '?'}</text>
              </g>
            );
          }
          if (m.axis === 'y' && s.yAxis) {
            const x = px(s.yAxis.u);
            const y = py(m.pos);
            return (
              <g key={i} pointerEvents="none">
                <line x1={x - 7} y1={y} x2={x} y2={y} stroke="#111827" strokeWidth={2} />
                <text x={x - 11} y={y + 4} fontSize={13} textAnchor="end" fill="#111827">{m.text || '?'}</text>
              </g>
            );
          }
          return null;
        })}
        {pending && (s.tool === 'xaxis' || s.tool === 'yaxis') && (
          <circle cx={px(pending.u)} cy={py(pending.v)} r={5} fill="#111827" pointerEvents="none" />
        )}

        {/* Gradient triangle */}
        {triGeom && (
          <g fill="none" stroke="#16a34a" strokeWidth={1.5} strokeDasharray="5 4" pointerEvents="none">
            <line x1={px(triGeom.p.u)} y1={py(triGeom.p.v)} x2={px(triGeom.r.u)} y2={py(triGeom.r.v)} />
            <line x1={px(triGeom.r.u)} y1={py(triGeom.r.v)} x2={px(triGeom.q.u)} y2={py(triGeom.q.v)} />
            <circle cx={px(triGeom.p.u)} cy={py(triGeom.p.v)} r={4} fill="#16a34a" stroke="none" />
            <circle cx={px(triGeom.q.u)} cy={py(triGeom.q.v)} r={4} fill="#16a34a" stroke="none" />
          </g>
        )}
        {pendingTri !== null && (
          <line
            x1={px(pendingTri)} y1={py(0)} x2={px(pendingTri)} y2={py(H_SMALL)}
            stroke="#16a34a" strokeDasharray="4 4" pointerEvents="none"
          />
        )}

        {/* Line of best fit */}
        {line && (
          <line
            x1={px(line.a.u)} y1={py(line.a.v)} x2={px(line.b.u)} y2={py(line.b.v)}
            stroke="#2563eb" strokeWidth={1.5} pointerEvents="none"
          />
        )}
        {pending && s.tool === 'line' && (
          <circle cx={px(pending.u)} cy={py(pending.v)} r={5} fill="#2563eb" pointerEvents="none" />
        )}
        {line && (['a', 'b'] as const).map((k) => {
          const pt = line[k];
          return (
            <circle
              key={k} cx={px(pt.u)} cy={py(pt.v)} r={8}
              fill="#2563eb" fillOpacity={0.25} stroke="#2563eb" strokeWidth={1.5}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                dragRef.current = k;
              }}
              onPointerMove={(e) => {
                if (dragRef.current !== k) return;
                const pos = toPaper(e.clientX, e.clientY);
                if (pos) moveEnd(k, pos);
              }}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
            />
          );
        })}

        {/* Plotted points, drawn as crosses */}
        {s.points.map((p, i) => (
          <path
            key={i}
            d={`M ${px(p.u) - 5} ${py(p.v) - 5} L ${px(p.u) + 5} ${py(p.v) + 5} M ${px(p.u) - 5} ${py(p.v) + 5} L ${px(p.u) + 5} ${py(p.v) - 5}`}
            stroke="#dc2626" strokeWidth={2} fill="none" pointerEvents="none"
          />
        ))}
      </svg>

      {/* Reading the triangle and calculating the gradient: the student's own work */}
      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>Gradient and intercept</h3>
        {reading ? (
          <p className="hint">
            Read from your line: P = ({fmt(reading.x1)}{unitText(xCol)}, {fmt(reading.y1)}{unitText(yCol)}) and
            Q = ({fmt(reading.x2)}{unitText(xCol)}, {fmt(reading.y2)}{unitText(yCol)}).
            Work out the gradient yourself: change in y ÷ change in x.
          </p>
        ) : (
          <p className="hint">
            {scale
              ? 'Make a gradient triangle with tool 6, then work out the gradient here.'
              : 'Write the scale on both axes first, so you can read values from your line.'}
          </p>
        )}
        <label className="small-label">Gradient and its unit</label>
        <div className="field-row">
          <input
            type="text" inputMode="decimal" value={s.answer} placeholder="Gradient"
            onChange={(e) => s.patch({ answer: e.target.value })}
          />
          <input
            type="text" value={s.answerUnit} placeholder="Unit"
            onChange={(e) => s.patch({ answerUnit: e.target.value })}
          />
        </div>
        <label className="small-label">
          Intercept: the value of y where your line meets the y axis (optional)
        </label>
        <input
          type="text" inputMode="decimal" value={s.intercept} placeholder="Intercept"
          onChange={(e) => s.patch({ intercept: e.target.value })}
        />
      </div>

      <div className="book-actions">
        <button className="btn" onClick={() => s.patch({ checked: true })}>Check my graph</button>
        <button
          className="btn danger"
          onClick={() => {
            if (window.confirm('Clear the whole graph paper and start again?')) {
              s.reset();
              setPending(null);
              setPendingTri(null);
              setEditing(null);
              setNote('');
            }
          }}
        >
          Clear graph paper
        </button>
      </div>

      {result && (
        <div className="marks">
          <h3>Marking: {result.score} / {result.max}</h3>
          <ul>
            {result.items.map((it) => (
              <li
                key={it.label}
                className={it.marks === it.max ? 'ok' : it.marks === 0 ? 'bad' : 'part'}
              >
                <strong>{it.marks}/{it.max}</strong> {it.label}: {it.note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}