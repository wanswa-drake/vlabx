import { useMemo, useState } from 'react';
import { useBook } from './labbookStore';
import { columnValues } from './table';
import { linearFit } from './stats';
import { Graph } from './Graph';
import { GraphPaper } from './GraphPaper';

const sig = (v: number) => String(Number(v.toPrecision(3)));

export function GraphPanel({ practical }: { practical: boolean }) {
  const [xId, setXId] = useState('');
  const [yId, setYId] = useState('');
  const [includeZero, setIncludeZero] = useState(true);
  const [showFit, setShowFit] = useState(true);

  const { columns: storedColumns, rows } = useBook();

  const columns = useMemo(
    () => (practical ? storedColumns.map((c) => ({ ...c, calculated: false })) : storedColumns),
    [practical, storedColumns]
  );
  const table = useMemo(() => rows.map((r) => columnValues(columns, r)), [columns, rows]);

  const xCol = columns.find((c) => c.id === xId) ?? columns[0];
  const yCol = columns.find((c) => c.id === yId) ?? columns[1] ?? columns[0];
  const xi = xCol ? columns.indexOf(xCol) : -1;
  const yi = yCol ? columns.indexOf(yCol) : -1;

  const points = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    if (xi < 0 || yi < 0) return pts;
    for (const vals of table) {
      const x = vals[xi]?.value;
      const y = vals[yi]?.value;
      if (x !== null && x !== undefined && y !== null && y !== undefined) pts.push({ x, y });
    }
    return pts;
  }, [table, xi, yi]);

  const fit = useMemo(
    () => (showFit ? linearFit(points.map((p) => p.x), points.map((p) => p.y)) : null),
    [points, showFit]
  );

  const label = (c: { name: string; unit: string } | undefined) =>
    c ? (c.unit ? `${c.name} (${c.unit})` : c.name) : '';
  const gradientUnit = xCol && yCol && xCol.unit && yCol.unit ? `${yCol.unit}/${xCol.unit}` : '';

  // Practical mode: blank graph paper that the student works on by hand
  if (practical) return <GraphPaper columns={columns} table={table} />;

  // Guided mode: the computer draws the graph
  if (columns.length < 2) return <p className="hint">Add at least two columns to draw a graph.</p>;

  return (
    <>
      <div className="graph-controls">
        <label>
          Y axis:{' '}
          <select value={yCol?.id} onChange={(e) => setYId(e.target.value)}>
            {columns.map((c) => (
              <option key={c.id} value={c.id}>{label(c) || 'Unnamed column'}</option>
            ))}
          </select>
        </label>
        <label>
          X axis:{' '}
          <select value={xCol?.id} onChange={(e) => setXId(e.target.value)}>
            {columns.map((c) => (
              <option key={c.id} value={c.id}>{label(c) || 'Unnamed column'}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={includeZero} onChange={(e) => setIncludeZero(e.target.checked)} />
          Start axes at zero
        </label>
        <label className="check">
          <input type="checkbox" checked={showFit} onChange={(e) => setShowFit(e.target.checked)} />
          Best-fit line
        </label>
      </div>

      <Graph points={points} xLabel={label(xCol)} yLabel={label(yCol)} includeZero={includeZero} fit={fit} />

      {points.length < 2 && <p className="hint">Fill in at least two complete rows to see a best-fit line.</p>}
      {fit && (
        <div className="fit">
          <p><strong>Gradient:</strong> {sig(fit.slope)}{gradientUnit && ` ${gradientUnit}`}</p>
          <p><strong>Intercept:</strong> {sig(fit.intercept)}{yCol?.unit && ` ${yCol.unit}`}</p>
          <p><strong>r²:</strong> {fit.r2.toFixed(4)} from {fit.n} points</p>
        </div>
      )}
    </>
  );
}
