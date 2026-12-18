import type { ReactNode } from 'react';
import { useItem, type Step } from './itemStore';
import { ITEMS } from './items';
import { Stepper, type StepDef } from './Stepper';
import { Countdown } from './Countdown';
import { SetupDiagram } from './diagrams';
import { TaskStep } from './steps/TaskStep';
import { PlanStep } from './steps/PlanStep';
import { AnalysisStep } from './steps/AnalysisStep';
import { HandInStep } from './steps/HandInStep';
import { Palette } from '../labs/electricity/components/Palette';
import { Bench } from '../labs/electricity/components/Bench';
import { Inspector } from '../labs/electricity/components/Inspector';
import { useBench } from '../labs/electricity/benchStore';
import { useBook } from '../labbook/labbookStore';
import { usePaper } from '../labbook/paperStore';
import { TablePanel } from '../labbook/TablePanel';
import { GraphPanel } from '../labbook/GraphPanel';
import { ReadingsMini } from '../labbook/ReadingsMini';
import { TASKS, taskForTopic } from '../labbook/tasks';

export function Session() {
  const s = useItem();
  const components = useBench((b) => b.components);
  const wires = useBench((b) => b.wires);
  const rows = useBook((b) => b.rows);
  const points = usePaper((p) => p.points);

  const item = ITEMS.find((i) => i.id === s.itemId);
  if (!item) return null;
  const task = TASKS.find((t) => t.id === item.taskId) ?? taskForTopic(item.topic);
  const r = s.report;

  const filled = rows.filter((x) => Object.values(x.cells).some((v) => v.trim() !== '')).length;
  const steps: StepDef[] = [
    { id: 'task', label: 'Task', done: s.step !== 'task' },
    { id: 'plan', label: 'Plan', done: r.aim.trim() !== '' && r.procedure.trim() !== '' },
    { id: 'bench', label: 'Bench', done: components.length > 0 && wires.length > 0 },
    { id: 'results', label: 'Results', done: filled >= 3 },
    { id: 'graph', label: 'Graph', done: points.length > 0 },
    { id: 'analysis', label: 'Analysis', done: r.conclusion.trim() !== '' && r.value.trim() !== '' },
    { id: 'handin', label: 'Hand in', done: s.handedInAt !== null },
  ];
  const order: Step[] = steps.map((x) => x.id);
  const idx = order.indexOf(s.step);
  const prev = idx > 0 ? order[idx - 1] : null;
  const next = idx < order.length - 1 ? order[idx + 1] : null;

  const reminder = (
    <details className="task-reminder">
      <summary>Task, hint and set-up</summary>
      <p>{item.task}</p>
      {item.hint && <p><strong>Hint:</strong> {item.hint}</p>}
      {item.diagram && <SetupDiagram kind={item.diagram} />}
    </details>
  );

  let body: ReactNode;
  switch (s.step) {
    case 'task':
      body = <TaskStep />;
      break;
    case 'plan':
      body = <PlanStep />;
      break;
    case 'bench':
      body = (
        <>
          {reminder}
          <main className="workspace">
            <Palette issued={item.apparatus} secrets={s.secrets} />
            <div className="bench-wrap"><Bench /></div>
            <Inspector />
          </main>
        </>
      );
      break;
    case 'results':
      body = (
        <>
          {reminder}
          <main className="session-split">
            <div className="bench-wrap"><Bench /></div>
            <Inspector />
            <div className="panel-scroll">
              <TablePanel topic={item.topic} task={task} practical selectableTask={false} />
            </div>
          </main>
        </>
      );
      break;
    case 'graph':
      body = (
        <>
          {reminder}
          <main className="session-split graph">
            <div className="panel-scroll wide"><GraphPanel practical /></div>
            <div className="panel-scroll"><ReadingsMini /></div>
          </main>
        </>
      );
      break;
    case 'analysis':
      body = <AnalysisStep />;
      break;
    default:
      body = <HandInStep />;
  }

  return (
    <div className="session">
      <Stepper
        steps={steps}
        current={s.step}
        onSelect={s.setStep}
        right={
          <>
            {s.exam && s.startedAt !== null && s.handedInAt === null && <Countdown startedAt={s.startedAt} />}
            {s.handedInAt !== null && <span className="timer">Handed in</span>}
            <button
              className="btn"
              onClick={() => {
                if (window.confirm('Leave this practical? Your bench and lab book stay as they are.')) s.leave();
              }}
            >
              Leave practical
            </button>
          </>
        }
      />
      <div className="session-body">{body}</div>
      {s.step !== 'handin' && (
        <div className="session-foot">
          <button className="btn" disabled={!prev} onClick={() => prev && s.setStep(prev)}>← Back</button>
          <button className="btn primary" disabled={!next} onClick={() => next && s.setStep(next)}>Next →</button>
        </div>
      )}
    </div>
  );
}