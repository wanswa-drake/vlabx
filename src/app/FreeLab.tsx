import { Palette } from '../labs/electricity/components/Palette';
import { Bench } from '../labs/electricity/components/Bench';
import { Inspector } from '../labs/electricity/components/Inspector';
import { LightLab } from '../labs/light/LightLab';
import { TOPICS, type TopicId } from './topics';

// Free experimenting: pick a topic and use any apparatus
export function FreeLab({ topic, setTopic }: { topic: TopicId; setTopic: (t: TopicId) => void }) {
  const current = TOPICS.find((t) => t.id === topic)!;
  return (
    <>
      <nav className="topics">
        {TOPICS.map((t) => (
          <button
            key={t.id}
            className={'topic' + (t.id === topic ? ' active' : '')}
            onClick={() => setTopic(t.id)}
          >
            {t.name}
            {!t.ready && <em>Coming soon</em>}
          </button>
        ))}
      </nav>

      {topic === 'electricity' && (
        <main className="workspace">
          <Palette />
          <div className="bench-wrap"><Bench /></div>
          <Inspector />
        </main>
      )}
      {topic === 'light' && <LightLab />}
      {!current.ready && (
        <main className="soon">
          <h2>{current.name}</h2>
          <p>Coming soon. Planned experiments: {current.planned}</p>
        </main>
      )}
    </>
  );
}