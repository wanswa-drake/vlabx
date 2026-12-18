import { useItem } from '../itemStore';
import { ITEMS } from '../items';
import { SetupDiagram } from '../diagrams';

export function TaskStep() {
  const s = useItem();
  const item = ITEMS.find((i) => i.id === s.itemId);
  if (!item) return null;

  return (
    <div className="step-page">
      <div className="item-card">
        <h3>Scenario</h3>
        <p>{item.scenario}</p>
        {item.diagram && (
          <>
            <h3>Experimental set-up</h3>
            <SetupDiagram kind={item.diagram} />
          </>
        )}
        <h3>Task</h3>
        <p>{item.task}</p>
        {item.hint && (
          <>
            <h3>Hint</h3>
            <p>{item.hint}</p>
          </>
        )}
        <h3>Apparatus</h3>
        <ul className="apparatus-list">
          {item.apparatus.map((a) => (
            <li key={a.id}>
              {a.name}
              {a.note && <span className="note"> ({a.note})</span>}
            </li>
          ))}
          <li>Connecting wires</li>
        </ul>
      </div>

      <div className="paper-box">
        <h3>Your practical work report will have these parts</h3>
        <ol className="apparatus-list">
          <li>Aim of the experiment</li>
          <li>Variables: independent, dependent and controlled</li>
          <li>Hypothesis</li>
          <li>List of apparatus and materials</li>
          <li>Procedure of the experiment and set-up</li>
          <li>Presentation of data: table of results, graph, calculation of the slope</li>
          <li>Sources of error</li>
          <li>Precautions</li>
          <li>Conclusion: does it qualify or disqualify the hypothesis?</li>
        </ol>
        <p className="hint">Read the task carefully, then press Next to write the first part of your report.</p>
      </div>
    </div>
  );
}