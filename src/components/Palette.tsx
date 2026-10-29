import { CATALOG, type ComponentDef } from '../catalog';
import { useBench } from '../store';
import { ComponentShape } from './ComponentShape';
import { BENCH_W, BENCH_H, clamp, snap } from '../bench-utils';

export function Palette() {
  const addComponent = useBench((s) => s.addComponent);
  const count = useBench((s) => s.components.length);

  const addNearCentre = (def: ComponentDef) => {
    const offset = (count % 6) * 20;
    const x = clamp(snap(BENCH_W / 2 - def.width / 2 + offset), 0, BENCH_W - def.width);
    const y = clamp(snap(BENCH_H / 2 - def.height / 2 + offset), 0, BENCH_H - def.height);
    addComponent(def.type, x, y);
  };

  return (
    <aside className="palette">
      <h2>Apparatus</h2>
      <p className="hint">Drag onto the bench, or tap to add.</p>
      <div className="palette-list">
        {Object.values(CATALOG).map((def) => (
          <button
            key={def.type}
            className="palette-item"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('application/vlabx', def.type);
              e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => addNearCentre(def)}
          >
            <svg viewBox={`-8 -8 ${def.width + 16} ${def.height + 16}`}>
              <ComponentShape type={def.type} />
            </svg>
            <span>{def.name}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}