import { useItem } from '../itemStore';
import { ITEMS } from '../items';
import { summarise } from '../scoring';
import { useBench } from '../../labs/electricity/benchStore';
import { useBook } from '../../labbook/labbookStore';
import { usePaper } from '../../labbook/paperStore';
import { TASKS, taskForTopic } from '../../labbook/tasks';
import { toCsv } from '../../labbook/table';

export function HandInStep() {
  const s = useItem();
  const components = useBench((b) => b.components);
  const wires = useBench((b) => b.wires);
  const { columns, rows } = useBook();
  const paper = usePaper();

  const item = ITEMS.find((i) => i.id === s.itemId);
  if (!item) return null;
  const r = s.report;
  const task = TASKS.find((t) => t.id === item.taskId) ?? taskForTopic(item.topic);

  const filled = rows.filter((x) => Object.values(x.cells).some((v) => v.trim() !== '')).length;
  const checks = [
    { ok: r.aim.trim() !== '' && r.hypothesis.trim() !== '', text: 'You wrote the aim, the variables and the hypothesis (step 2).' },
    { ok: r.apparatusList.trim() !== '' && r.procedure.trim() !== '', text: 'You wrote the list of apparatus and the procedure (step 2).' },
    { ok: components.length > 0 && wires.length > 0, text: 'You set up the apparatus on the bench (step 3).' },
    { ok: filled >= 5, text: `You recorded at least 5 readings (you have ${filled}) (step 4).` },
    { ok: paper.points.length > 0 && paper.line !== null, text: 'You plotted your graph and drew the line (step 5).' },
    { ok: r.working.trim() !== '' && r.value.trim() !== '', text: 'You worked out the slope and your final answer (step 6).' },
    {
      ok: r.errors.trim() !== '' && r.precautions.trim() !== '' && r.conclusion.trim() !== '' && r.verdict !== '',
      text: 'You wrote the sources of error, the precautions and the conclusion (step 6).',
    },
  ];

  const downloadCsv = () => {
    const blob = new Blob([toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vlabx-my-results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Before handing in
  if (s.handedInAt === null) {
    return (
      <div className="step-page">
        <div className="paper-box">
          <h3>Before you hand in</h3>
          <ul className="check-list">
            {checks.map((c) => (
              <li key={c.text} className={c.ok ? 'ok' : 'bad'}>{c.ok ? '✓' : '✗'} {c.text}</li>
            ))}
          </ul>
          <p className="hint">You can go back to any step to finish your work. When you hand in, your report is marked.</p>
        </div>
        <div className="book-actions">
          <button
            className="btn primary"
            onClick={() => {
              const missing = checks.filter((c) => !c.ok).length;
              const text = missing > 0
                ? `${missing} part(s) are not finished. Hand in anyway?`
                : 'Hand in your practical now?';
              if (window.confirm(text)) s.handIn();
            }}
          >
            Hand in my practical
          </button>
        </div>
      </div>
    );
  }

  // After handing in: the examiner's marks and the model response
  const summary = summarise({ item, report: r, secrets: s.secrets, columns, rows, task, paper });
  const m = item.model;

  return (
    <div className="step-page">
      <div className="marks">
        <h3>Your practical: {summary.score} / {summary.max}</h3>
        <table className="summary-table">
          <tbody>
            {summary.sections.map((sec) => (
              <tr key={sec.label}>
                <td>{sec.label}</td>
                <td><strong>{sec.score} / {sec.max}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {summary.sections.map((sec) => (
        <details key={sec.label} className="marks">
          <summary><strong>{sec.label}</strong>: {sec.score} / {sec.max}</summary>
          <ul>
            {sec.items.map((it) => (
              <li key={it.label} className={it.marks === it.max ? 'ok' : it.marks === 0 ? 'bad' : 'part'}>
                <strong>{it.marks}/{it.max}</strong> {it.label}: {it.note}
              </li>
            ))}
          </ul>
        </details>
      ))}

      <div className="marks">
        <h3>Model response</h3>
        <p><strong>Aim:</strong> {m.aim}</p>
        <p><strong>Independent variable:</strong> {m.independent}</p>
        <p><strong>Dependent variable:</strong> {m.dependent}</p>
        <p><strong>Controlled variable:</strong> {m.controlled}</p>
        <p><strong>Hypothesis:</strong> {m.hypothesis}</p>
        <p><strong>List of apparatus:</strong> {m.apparatus}</p>
        <p><strong>Procedure:</strong></p>
        <ol type="a">{m.procedure.map((p) => (<li key={p}>{p}</li>))}</ol>
        <p><strong>Calculation:</strong> {m.working}</p>
        <p><strong>Sources of error:</strong></p>
        <ul>{item.guide.errors.map((e) => (<li key={e.text}>{e.text}</li>))}</ul>
        <p><strong>Precautions:</strong></p>
        <ul>{item.guide.precautions.map((e) => (<li key={e.text}>{e.text}</li>))}</ul>
        <p><strong>Conclusion:</strong> {m.conclusion}</p>
      </div>

      <div className="book-actions">
        <button className="btn" onClick={downloadCsv}>Download my results (CSV)</button>
        <button className="btn primary" onClick={s.leave}>Finish and return to the lab</button>
      </div>
    </div>
  );
}