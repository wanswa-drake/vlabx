import { useMemo, useState } from 'react';
import { useBook } from './labbookStore';
import { usePaper } from './paperStore';
import { TEMPLATES, templateForTopic, type Template } from './templates';
import { TASKS, type Task } from './tasks';
import { checkTable } from './tableCheck';
import {
  LETTERS, MAX_COLUMNS, columnValues, formatNumber, headingOf, toCsv, type CellValue,
} from './table';
import { TOPICS, type TopicId } from '../app/topics';

const cellText = (cv: CellValue | undefined) =>
  cv?.error ? 'Error' : cv && cv.value !== null ? formatNumber(cv.value) : '';

interface Props {
  topic: TopicId;
  task: Task;
  practical: boolean;
  selectableTask: boolean; // true in the free Lab book, false inside a practical
}

export function TablePanel({ topic, task, practical, selectableTask }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const [checkedSnap, setCheckedSnap] = useState<string | null>(null);

  const {
    columns: storedColumns, rows, templateId, addRow, removeRow, setCell,
    addColumn, removeColumn, updateColumn, setHeading, applyTemplate, setTask, clearReadings, newTable,
  } = useBook();

  // In practical mode nothing is calculated for the student: every column is typed by hand
  const columns = useMemo(
    () => (practical ? storedColumns.map((c) => ({ ...c, calculated: false })) : storedColumns),
    [practical, storedColumns]
  );
  const table = useMemo(() => rows.map((r) => columnValues(columns, r)), [columns, rows]);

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
  };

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

  // Enter moves down the column, like writing the next reading underneath
  const focusCell = (r: number, c: number) =>
    window.setTimeout(() => {
      document.querySelector<HTMLInputElement>(`[data-cell="${r}-${c}"]`)?.focus();
    }, 0);

  // Friendly reminders about the headings
  const nudges = columns
    .map((c, i) => {
      if (headingOf(c).trim() === '') return `Column ${i + 1} needs a heading.`;
      if (c.unit.trim() === '') {
        return `The heading of column ${i + 1} needs a unit, for example ${c.name} (unit). Write (none) if it has no unit.`;
      }
      return '';
    })
    .filter(Boolean);

  return (
    <>
      {selectableTask && (
        <div className="task-box">
          <label className="small-label">Your practical</label>
          <select value={task.id} onChange={(e) => { setTask(e.target.value); setCheckedSnap(null); }}>
            {TASKS.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <p className="task-aim"><strong>Aim:</strong> {task.aim}</p>
        </div>
      )}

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
        <li>Decide what you will measure and calculate.</li>
        <li>Write a heading for each column as quantity (unit), for example t (s).</li>
        <li>
          Fill in a row for each reading as you take it. Use a decimal point, for example 0.25.
          Press Enter to move to the next row.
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
          <h3>Your table of results is empty</h3>
          <p>
            Think about what you need to measure. Add a column for each quantity and write its heading as
            quantity (unit), for example “Time, t (s)”.
          </p>
          <button className="btn primary" onClick={() => addColumn(false)}>Add your first column</button>
        </div>
      ) : (
        <div className="real-table-wrap">
          <table className="real-table">
            <caption>Table of results</caption>
            <thead>
              <tr>
                {columns.map((c, i) => (
                  <th key={c.id}>
                    {!practical && <div className="th-letter">{LETTERS[i]}</div>}
                    <input
                      value={headingOf(c)}
                      placeholder="quantity (unit)"
                      aria-label={`Heading of column ${i + 1}`}
                      onChange={(e) => setHeading(c.id, e.target.value)}
                    />
                    {c.calculated && (
                      <>
                        <input
                          className="th-formula" value={c.formula} placeholder="formula, e.g. A/B"
                          onChange={(e) => updateColumn(c.id, { formula: e.target.value })}
                        />
                        {colError(i) && <div className="formula-error">{colError(i)}</div>}
                      </>
                    )}
                    <button
                      className="th-x" title="Remove this column" aria-label={`Remove column ${i + 1}`}
                      onClick={() => {
                        if (!hasData || window.confirm('Remove this column and its readings?')) removeColumn(c.id);
                      }}
                    >
                      ×
                    </button>
                  </th>
                ))}
                {columns.length < MAX_COLUMNS && (
                  <th className="edge">
                    <button className="icon-btn" title="Add a column" onClick={() => addColumn(false)}>+</button>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={r.id}>
                  {columns.map((c, ci) => {
                    if (c.calculated) {
                      return (
                        <td key={c.id} className="calc" title={table[ri]?.[ci]?.error}>
                          {cellText(table[ri]?.[ci])}
                        </td>
                      );
                    }
                    const text = r.cells[c.id] ?? '';
                    const invalid = text.trim() !== '' && !Number.isFinite(Number(text.trim().replace(',', '.')));
                    return (
                      <td key={c.id}>
                        <input
                          data-cell={`${ri}-${ci}`}
                          className={invalid ? 'bad' : ''}
                          title={invalid ? 'Type a number, for example 0.25' : undefined}
                          value={text}
                          inputMode="decimal"
                          aria-label={`${c.name || 'Column'}, reading ${ri + 1}`}
                          onChange={(e) => setCell(r.id, c.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (ri === rows.length - 1) addRow();
                              focusCell(ri + 1, ci);
                            }
                          }}
                        />
                      </td>
                    );
                  })}
                  <td className="edge">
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
          <button className="btn add-row-btn" onClick={addRow}>+ Add a row</button>
          {nudges.map((n) => (
            <p key={n} className="col-hint">{n}</p>
          ))}
        </div>
      )}

      <div className="book-actions">
        {practical && (
          <button className="btn primary" disabled={columns.length === 0} onClick={() => setCheckedSnap(snapshot)}>
            Check my table
          </button>
        )}
        {!practical && <button className="btn" onClick={() => addColumn(true)}>Add calculated column</button>}
        <button className="btn" onClick={downloadCsv} disabled={columns.length === 0}>Download CSV</button>
        <button
          className="btn danger" disabled={!hasData}
          onClick={() => { if (window.confirm('Clear all the readings? Your headings stay.')) clearReadings(); }}
        >
          Clear readings
        </button>
        <button
          className="btn danger" disabled={columns.length === 0}
          onClick={() => {
            if (window.confirm('Start a new table? This removes all columns, readings and your graph.')) {
              newTable();
              usePaper.getState().reset();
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
              <li key={it.label} className={it.marks === it.max ? 'ok' : it.marks === 0 ? 'bad' : 'part'}>
                <strong>{it.marks}/{it.max}</strong> {it.label}: {it.note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}