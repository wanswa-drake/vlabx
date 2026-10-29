import { LightShelf } from './LightShelf';
import { LightBench } from './LightBench';
import { LightPanel } from './LightPanel';

export function LightLab() {
  return (
    <main className="workspace">
      <LightShelf />
      <div className="bench-wrap"><LightBench /></div>
      <LightPanel />
    </main>
  );
}