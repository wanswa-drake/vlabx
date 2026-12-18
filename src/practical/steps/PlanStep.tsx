import { useItem } from '../itemStore';
import { ITEMS } from '../items';
import { checkMethod, checkPlan } from '../reportCheck';
import { SetupDiagram } from '../diagrams';

export function PlanStep() {
  const s = useItem();
  const item = ITEMS.find((i) => i.id === s.itemId);
  if (!item) return null;
  const r = s.report;
  const feedback = !s.exam && s.planChecked;
  const planRes = feedback ? checkPlan(item, r) : null;
  const methodRes = feedback ? checkMethod(item, r) : null;

  return (
    <div className="step-page">
      <details className="task-reminder">
        <summary>Show the task, hint, set-up and apparatus</summary>
        <p>{item.task}</p>
        {item.hint && <p><strong>Hint:</strong> {item.hint}</p>}
        {item.diagram && <SetupDiagram kind={item.diagram} />}
        <ul className="apparatus-list">
          {item.apparatus.map((a) => (<li key={a.id}>{a.name}</li>))}
        </ul>
      </details>

      <div className="paper-box">
        <h3>(a) Aim of the experiment</h3>
        <textarea
          rows={2} value={r.aim} placeholder="An experiment to determine …"
          onChange={(e) => s.setReport({ aim: e.target.value })}
        />
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(b) Variables of the experiment</h3>
        <label className="small-label">Independent variable (the one you change)</label>
        <input type="text" value={r.independent} onChange={(e) => s.setReport({ independent: e.target.value })} />
        <label className="small-label">Dependent variable (the one you measure)</label>
        <input type="text" value={r.dependent} onChange={(e) => s.setReport({ dependent: e.target.value })} />
        <label className="small-label">Controlled variable (kept constant)</label>
        <input type="text" value={r.controlled} onChange={(e) => s.setReport({ controlled: e.target.value })} />
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(c) Hypothesis</h3>
        <p className="hint">A statement your experiment will test and prove or disprove at the end.</p>
        <textarea
          rows={2} value={r.hypothesis}
          onChange={(e) => s.setReport({ hypothesis: e.target.value })}
        />
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(d) List of apparatus and materials</h3>
        <textarea rows={3} value={r.apparatusList} onChange={(e) => s.setReport({ apparatusList: e.target.value })} />
      </div>

      <div className="paper-box" style={{ marginTop: 12 }}>
        <h3>(e) Procedure of the experiment and set-up</h3>
        <p className="hint">Write the steps in order: (a), (b), (c) … Say how the apparatus is set up and how you repeat the readings.</p>
        <textarea rows={8} value={r.procedure} onChange={(e) => s.setReport({ procedure: e.target.value })} />
      </div>

      {!s.exam ? (
        <div className="book-actions">
          <button className="btn" onClick={s.checkPlanNow}>Check this part</button>
        </div>
      ) : (
        <p className="hint">Exam mode: there is no feedback. The examiner marks your report when you hand in.</p>
      )}

      {planRes && methodRes && (
        <div className="marks">
          <h3>Feedback: {planRes.score + methodRes.score} / {planRes.max + methodRes.max}</h3>
          <ul>
            {[...planRes.items, ...methodRes.items].map((it) => (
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