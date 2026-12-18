import { useItem } from './itemStore';
import { itemsForTopic } from './items';
import { useBench } from '../labs/electricity/benchStore';
import { useBook } from '../labbook/labbookStore';
import { TOPICS, type TopicId } from '../app/topics';

export function ItemChooser({ topic, onClose }: { topic: TopicId; onClose: () => void }) {
  const choose = useItem((s) => s.choose);
  const topicName = TOPICS.find((t) => t.id === topic)?.name ?? '';
  const options = itemsForTopic(topic);

  const start = (id: string, exam: boolean) => {
    const busy = useBench.getState().components.length > 0 || useBook.getState().columns.length > 0;
    if (busy && !window.confirm('Starting a practical gives you a fresh bench and a blank lab book. Continue?')) return;
    choose(id, exam);
    onClose();
  };

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <section className="sheet">
        <div className="book-head">
          <h2>Practicals: {topicName}</h2>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
        <div className="sheet-body">
          {options.length === 0 ? (
            <p className="hint">
              Practicals for {topicName} are coming soon. You can still experiment freely on the bench.
            </p>
          ) : (
            <>
              <p className="hint">
                Read the scenarios, then choose one. In exam mode a 2-hour countdown starts and there is no feedback
                until you hand in.
              </p>
              {options.map((it) => (
                <div className="item-card" key={it.id}>
                  <h3>{it.title}</h3>
                  <p>{it.scenario}</p>
                  <div className="book-actions">
                    <button className="btn primary" onClick={() => start(it.id, false)}>Practise this practical</button>
                    <button className="btn" onClick={() => start(it.id, true)}>Exam mode (2 hours)</button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </section>
    </>
  );
}