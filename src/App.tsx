import { useEffect, useState } from 'react';
import { Palette } from './components/Palette';
import { Bench } from './components/Bench';
import { Inspector } from './components/Inspector';
import { LightLab } from './labs/light/LightLab';
import { TOPICS, type TopicId } from './topics';
import { useBench } from './store';
import { solveCircuit } from './solver';
import './App.css';

export default function App() {
  const [topic, setTopic] = useState<TopicId>('electricity');

  const components = useBench((s) => s.components);
  const wires = useBench((s) => s.wires);
  const blowBulb = useBench((s) => s.blowBulb);
  const result = solveCircuit(components, wires);

  // A bulb given far too much voltage blows, and stays blown until replaced
  useEffect(() => {
    result.blowBulbs.forEach((id) => blowBulb(id));
  }, [result, blowBulb]);

  const current = TOPICS.find((t) => t.id === topic)!;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          VLabX <span>Virtual Laboratory</span>
        </div>
        <nav className="tabs">
          <button className="tab active">Physics</button>
          <button className="tab" disabled>Chemistry <em>Coming soon</em></button>
          <button className="tab" disabled>Biology <em>Coming soon</em></button>
        </nav>
      </header>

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
    </div>
  );
}