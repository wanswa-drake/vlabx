import { useItem } from '../itemStore';
import { ITEMS } from '../items';
import { checkWriteUp } from '../reportCheck';

export function AnalysisStep() {
  const s = useItem();
  const item = ITEMS.find((i) => i.id === s.itemId);
  if (!item) return null;
  const r = s.report;
  const result = !s.exam && s.writeUpChecked ? checkWriteUp(item, r) : null;

  return (
    <div className="step-page">
      <div className="item-card">
        <h3>Task</h3>
        <p>{item.task}</p>
        {item.hint && <p><strong>Hint:</strong> {item.hint}</p>}
      </div>

      <div className="paper-box">
        <h3>(f) Calculation of the slope and of your final answer</h3>
        <p className="hint">Show your working, for example S = (y₂ − y₁) ÷ (x₂ − x₁) = …</p>
        <textarea rows={4} value={r.working} onChange={(e) => s.setReport({ working: e.target.value })} />
        <label className="small-label">Your value for {item.answer.label}, and its unit</label>
        <div className="field-row">
          <input
            type="text" inputMode="decimal" value={r.value} placeholder="Value"
            onChange={(e) => s.setReport({ value: e.target.value })}
          />
          <input
            type="text" value={r.unit} placeholder="Unit"
            onChange={(e) => s.setReport({ unit: e.target.value })}
          />
        </div>
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(g) Sources of error</h3>
        <textarea rows={3} value={r.errors} onChange={(e) => s.setReport({ errors: e.target.value })} />
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(h) Precautions</h3>
        <textarea rows={3} value={r.precautions} onChange={(e) => s.setReport({ precautions: e.target.value })} />
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(i) Conclusion</h3>
        <p className="hint">The conclusion either qualifies or disqualifies your hypothesis.</p>
        <label className="radio">
          <input
            type="radio" name="verdict" checked={r.verdict === 'qualified'}
            onChange={() => s.setReport({ verdict: 'qualified' })}
          />
          My hypothesis is qualified (my results support it)
        </label>
        <label className="radio">
          <input
            type="radio" name="verdict" checked={r.verdict === 'disqualified'}
            onChange={() => s.setReport({ verdict: 'disqualified' })}
          />
          My hypothesis is disqualified (my results do not support it)
        </label>
        <textarea
          rows={3} value={r.conclusion} placeholder="Explain, using the value of your slope, your intercept or your graph."
          onChange={(e) => s.setReport({ conclusion: e.target.value })}
        />
      </div>

      {!s.exam ? (
        <div className="book-actions">
          <button className="btn" onClick={s.checkWriteUpNow}>Check this part</button>
        </div>
      ) : (
        <p className="hint">Exam mode: there is no feedback. The examiner marks your report when you hand in.</p>
      )}

      {result && (
        <div className="marks">
          <h3>Feedback: {result.score} / {result.max}</h3>
          <ul>
            {result.items.map((it) => (
              <li key={it.label} className={it.marks === it.max ? 'ok' : it.marks === 0 ? 'bad' : 'part'}>
                <strong>{it.marks}/{it.max}</strong> {it.label}: {it.note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}