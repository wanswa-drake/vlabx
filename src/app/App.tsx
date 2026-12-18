import { useEffect, useState } from 'react';
import { TopBar } from './TopBar';
import { FreeLab } from './FreeLab';
import { Session } from '../practical/Session';
import { ItemChooser } from '../practical/ItemChooser';
import { useItem } from '../practical/itemStore';
import { LabBook } from '../labbook/LabBook';
import { useBench } from '../labs/electricity/benchStore';
import { solveCircuit } from '../labs/electricity/solver';
import type { TopicId } from './topics';
import './App.css';

export default function App() {
  const [topic, setTopic] = useState<TopicId>('electricity');
  const [showBook, setShowBook] = useState(false);
  const [showChooser, setShowChooser] = useState(false);
  const inSession = useItem((s) => s.itemId !== null);

  const components = useBench((s) => s.components);
  const wires = useBench((s) => s.wires);
  const blowBulb = useBench((s) => s.blowBulb);
  const result = solveCircuit(components, wires);

  // A bulb or fuse given far too much voltage or current fails, and stays failed until replaced
  useEffect(() => {
    result.blowIds.forEach((id) => blowBulb(id));
  }, [result, blowBulb]);

  return (
    <div className="app">
      <TopBar
        inSession={inSession}
        onChooser={() => setShowChooser(true)}
        onBook={() => setShowBook(true)}
      />

      {inSession ? <Session /> : <FreeLab topic={topic} setTopic={setTopic} />}

      {showChooser && !inSession && <ItemChooser topic={topic} onClose={() => setShowChooser(false)} />}
      {showBook && !inSession && <LabBook topic={topic} onClose={() => setShowBook(false)} />}
    </div>
  );
}