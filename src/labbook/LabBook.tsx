import { useState } from 'react';
import { useBook } from './labbookStore';
import { useSettings } from '../app/settings';
import { TASKS, taskForTopic } from './tasks';
import { TablePanel } from './TablePanel';
import { GraphPanel } from './GraphPanel';
import type { TopicId } from '../app/topics';

// The Lab book as an overlay, for free experimenting outside a practical
export function LabBook({ topic, onClose }: { topic: TopicId; onClose: () => void }) {
  const [tab, setTab] = useState<'table' | 'graph'>('table');
  const practical = useSettings((s) => s.practical);
  const setPractical = useSettings((s) => s.setPractical);
  const taskId = useBook((s) => s.taskId);
  const task = TASKS.find((t) => t.id === taskId) ?? taskForTopic(topic);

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
              <input type="checkbox" checked={practical} onChange={(e) => setPractical(e.target.checked)} />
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
          {tab === 'table' ? (
            <TablePanel topic={topic} task={task} practical={practical} selectableTask />
          ) : (
            <GraphPanel practical={practical} />
          )}
        </div>
      </section>
    </>
  );
}