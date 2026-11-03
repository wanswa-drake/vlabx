import { useMemo, useState } from 'react';
import { useBook } from './labbookStore';
import { useSettings } from '../settings';
import { usePaper } from './paperStore';
import { TEMPLATES, templateForTopic, type Template } from './templates';
import { TASKS, taskForTopic } from './tasks';
import { checkTable } from './tableCheck';
import { TOPICS, type TopicId } from '../topics';
import { LETTERS, columnValues, formatNumber, toCsv, type CellValue } from './table';
import { linearFit } from './stats';
import { Graph } from './Graph';
import { GraphPaper } from './GraphPaper';

const sig = (v: number) => String(Number(v.toPrecision(3)));

const cellText = (cv: CellValue | undefined) =>
  cv?.error ? 'Error' : cv && cv.value !== null ? formatNumber(cv.value) : '';

export function LabBook({ topic, onClose }: { topic: TopicId; onClose: () => void }) {
  const [tab, setTab] = useState<'table' | 'graph'>('table');
  const [xId, setXId] = useState('');
  const [yId, setYId] = useState('');
  const [includeZero, setIncludeZero] = useState(true);
  const [showFit, setShowFit] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [checkedSnap, setCheckedSnap] = useState<string | null>(null);

  const practical = useSettings((s) => s.practical);
  const setPractical = useSettings((s) => s.setPractical);

  const {
    columns: storedColumns, rows, templateId, taskId, addRow, removeRow, setCell,
    addColumn, removeColumn, updateColumn, applyTemplate, setTask, clearReadings, newTable,
  } = useBook();

  // In practical mode nothing is calculated for the student: every column is typed by hand
  const columns = useMemo(
    () => (practical ? storedColumns.map((c) => ({ ...c, calculated: false })) : storedColumns),
    [practical, storedColumns]
  );

  const table = useMemo(() => rows.map((r) => columnValues(columns, r)), [columns, rows]);

  const task = TASKS.find((t) => t.id === taskId) ?? taskForTopic(topic);

  // Feedback on the table stays only until the student changes something
  const snapshot = JSON.stringify([storedColumns, rows, task.id]);
  const tableResult = practical && checkedSnap === snapshot ? checkTable(storedColumns, rows, task) : null;

  const hasData = rows.some((r) => Object.values(r.cells).some((v) => v.trim() !== ''));
  const suggested = templateForTopic(topic);
  const topicName = TOPICS.find((t) => t.id === topic)?.name ?? '';
  const showSuggestion = !practical && !!suggested && suggested.id !== templateId && !hasData && !dismissed;

  const chooseTemplate = (t: Template) => {
    if (hasData && !window.confirm('Starting a new table clears the readings in this one. Continue?')) return;
    applyTemplate(t);
    usePaper.getState().reset(); // the graph paper belonged to the old table
    setXId('');
    setYId('');
  };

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

  const downloadCsv = () => {
    const blob = new Blob([toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vlabx-lab-book.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const colError = (ci: number) => table.map((r) => r[ci]?.error).find(Boolean);

  return (
    <>
      <div className="book-backdrop" onClick={onClose} />
      <section className="book">
        <div className="book-head">
          <h2>Lab book</h2>
          <div className="book-head-right">
            <label
              className="check"
              title="Practical mode: you design the table, take every reading, plot every point and calculate every value yourself"
            >
              <input
                type="checkbox" checked={practical}
                onChange={(e) => setPractical(e.target.checked)}
              />
              Practical mode (nothing automatic)
            </label>
            <button className="btn" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="book-tabs">
          <button className={'book-tab' + (tab === 'table' ? ' active' : '')} onClick={() => setTab('table')}>
            Table
          </button>
          <button className={'book-tab' + (tab === 'graph' ? ' active' : '')} onClick={() => setTab('graph')}>
            Graph
          </button>
        </div>

        <div className="book-body">
          {tab === 'table' && (
            <>
              <div className="task-box">
                <label className="small-label">Your practical</label>
                <select value={task.id} onChange={(e) => { setTask(e.target.value); setCheckedSnap(null); }}>
                  {TASKS.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
                <p className="task-aim"><strong>Aim:</strong> {task.aim}</p>
              </div>

              {showSuggestion && suggested && (
                <div className="suggest">
                  <span>
                    You are working in <strong>{topicName}</strong>. Use the
                    {' '}<strong>{suggested.title}</strong> table for this experiment?
                  </span>
                  <button className="btn" onClick={() => chooseTemplate(suggested)}>Yes, use it</button>
                  <button className="btn" onClick={() => setDismissed(true)}>No thanks</button>
                </div>
              )}

              <ol className="book-steps">
                <li>Decide what you will measure.</li>
                <li>Add a column for each quantity. Write its name and its unit in the heading.</li>
                <li>
                  Add a row for each reading and type the numbers as you take them. Use a decimal
                  point, for example 0.25.
                  {!practical && ' Calculated columns use column letters, for example A/B.'}
                </li>
              </ol>

              {!practical && (
                <div className="template-bar">
                  <span className="small-label">Ready-made tables (guided mode):</span>
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      title={t.description}
                      className={'tool-btn' + (t.id === templateId ? ' active' : '')}
                      onClick={() => chooseTemplate(t)}
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              )}

              {columns.length === 0 ? (
                <div className="empty-table">
                  <h3>Your results table is empty</h3>
                  <p>
                    Think about what you need to measure. Add a column for each quantity, then give it a
                    heading with its unit, for example “Time, t (s)”.
                  </p>
                  <button className="btn primary" onClick={() => addColumn(false)}>Add your first column</button>
                </div>
              ) : (
                <>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="book-table">
                      <thead>
                        <tr>
                          <th className="rowno" />
                          {columns.map((c, i) => (
                            <th key={c.id}>
                              {!practical && (
                                <div className="col-letter">
                                  Column {LETTERS[i]}{c.calculated ? ' (calculated)' : ''}
                                </div>
                              )}
                              <label className="small-label">Quantity</label>
                              <input
                                value={c.name} placeholder="e.g. Time"
                                onChange={(e) => updateColumn(c.id, { name: e.target.value })}
                              />
                              <label className="small-label">Unit</label>
                              <input
                                value={c.unit} placeholder="e.g. s"
                                onChange={(e) => updateColumn(c.id, { unit: e.target.value })}
                              />
                              {c.name.trim() === '' && (
                                <p className="col-hint">Write what this column shows.</p>
                              )}
                              {c.name.trim() !== '' && c.unit.trim() === '' && (
                                <p className="col-hint">Add a unit (or write none).</p>
                              )}
                              {c.note && <p className="col-note">{c.note}</p>}
                              {c.calculated && (
                                <>
                                  <label className="small-label">Formula (use column letters)</label>
                                  <input
                                    value={c.formula} placeholder="e.g. A/B"
                                    onChange={(e) => updateColumn(c.id, { formula: e.target.value })}
                                  />
                                  {colError(i) && <p className="formula-error">{colError(i)}</p>}
                                </>
                              )}
                              <button
                                className="link"
                                onClick={() => {
                                  if (!hasData || window.confirm('Remove this column and its readings?')) {
                                    removeColumn(c.id);
                                  }
                                }}
                              >
                                Remove column
                              </button>
                            </th>
                          ))}
                          <th className="rowno" />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r, ri) => (
                          <tr key={r.id}>
                            <td className="rowno">{ri + 1}</td>
                            {columns.map((c, ci) => {
                              if (c.calculated) {
                                return (
                                  <td key={c.id} className="calc" title={table[ri]?.[ci]?.error}>
                                    {cellText(table[ri]?.[ci])}
                                  </td>
                                );
                              }
                              const text = r.cells[c.id] ?? '';
                              const invalid =
                                text.trim() !== '' && !Number.isFinite(Number(text.trim().replace(',', '.')));
                              return (
                                <td key={c.id}>
                                  <input
                                    className={invalid ? 'bad' : ''}
                                    title={invalid ? 'Type a number, for example 0.25' : undefined}
                                    value={text}
                                    inputMode="decimal"
                                    aria-label={`${c.name || 'Column'}, reading ${ri + 1}`}
                                    onChange={(e) => setCell(r.id, c.id, e.target.value)}
                                  />
                                </td>
                              );
                            })}
                            <td className="rowno">
                              <button
                                className="icon-btn" title="Remove this row"
                                aria-label={`Remove row ${ri + 1}`}
                                onClick={() => removeRow(r.id)}
                              >
                                ×
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {rows.length === 0 && (
                    <p className="hint">Add a row for your first reading.</p>
                  )}
                </>
              )}

              <div className="book-actions">
                <button className="btn" onClick={() => addColumn(false)}>Add column</button>
                <button className="btn" onClick={addRow} disabled={columns.length === 0}>Add row</button>
                {!practical && (
                  <button className="btn" onClick={() => addColumn(true)}>Add calculated column</button>
                )}
                {practical && (
                  <button
                    className="btn primary" disabled={columns.length === 0}
                    onClick={() => setCheckedSnap(snapshot)}
                  >
                    Check my table
                  </button>
                )}
                <button className="btn" onClick={downloadCsv} disabled={columns.length === 0}>Download CSV</button>
                <button
                  className="btn danger" disabled={!hasData}
                  onClick={() => {
                    if (window.confirm('Clear all the readings? Your headings stay.')) clearReadings();
                  }}
                >
                  Clear readings
                </button>
                <button
                  className="btn danger" disabled={columns.length === 0}
                  onClick={() => {
                    if (window.confirm('Start a new table? This removes all columns, readings and your graph.')) {
                      newTable();
                      usePaper.getState().reset();
                      setXId('');
                      setYId('');
                      setCheckedSnap(null);
                    }
                  }}
                >
                  New table
                </button>
              </div>

              {tableResult && (
                <div className="marks">
                  <h3>Table feedback: {tableResult.score} / {tableResult.max}</h3>
                  <ul>
                    {tableResult.items.map((it) => (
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
            </>
          )}

          {tab === 'graph' && practical && <GraphPaper columns={columns} table={table} />}

          {tab === 'graph' && !practical && (
            <>
              {columns.length < 2 ? (
                <p className="hint">Add at least two columns to draw a graph.</p>
              ) : (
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

                  <Graph
                    points={points}
                    xLabel={label(xCol)}
                    yLabel={label(yCol)}
                    includeZero={includeZero}
                    fit={fit}
                  />

                  {points.length < 2 && (
                    <p className="hint">Fill in at least two complete rows to see a best-fit line.</p>
                  )}
                  {fit && (
                    <div className="fit">
                      <p><strong>Gradient:</strong> {sig(fit.slope)}{gradientUnit && ` ${gradientUnit}`}</p>
                      <p><strong>Intercept:</strong> {sig(fit.intercept)}{yCol?.unit && ` ${yCol.unit}`}</p>
                      <p><strong>r²:</strong> {fit.r2.toFixed(4)} from {fit.n} points</p>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}