import { CATALOG, CATALOG_LIST, type ComponentDef } from '../catalog';
import { useBench } from '../benchStore';
import { ComponentShape } from './ComponentShape';
import { BENCH_W, BENCH_H, clamp, snap } from '../bench-utils';
import type { ApparatusLine } from '../../../practical/items';

interface Props {
  issued?: ApparatusLine[];         // during a practical: only the apparatus on the list
  secrets?: Record<string, number>; // this attempt's hidden values
}

export function Palette({ issued, secrets = {} }: Props) {
  const addComponent = useBench((s) => s.addComponent);
  const components = useBench((s) => s.components);
  const count = components.length;

  const spot = (def: ComponentDef) => {
    const offset = (count % 6) * 20;
    return {
      x: clamp(snap(BENCH_W / 2 - def.width / 2 + offset), 0, BENCH_W - def.width),
      y: clamp(snap(BENCH_H / 2 - def.height / 2 + offset), 0, BENCH_H - def.height),
    };
  };

  const addFree = (def: ComponentDef) => {
    const p = spot(def);
    addComponent(def.type, p.x, p.y);
  };

  // Apparatus from the list can carry fixed and hidden values
  const addIssued = (line: ApparatusLine) => {
    const def = CATALOG[line.type];
    const p = spot(def);
    const values: Record<string, number> = { ...line.values };
    if (line.secret && secrets[line.id] !== undefined) values[line.secret.key] = secrets[line.id];
    addComponent(line.type, p.x, p.y, { values, hidden: line.hidden, fixed: line.fixed, tag: line.id });
  };

  if (issued) {
    return (
      <aside className="palette">
        <h2>Your apparatus</h2>
        <p className="hint">Tap an item to put it on the bench, then drag it into place.</p>
        <div className="palette-list">
          {issued.map((line) => {
            const used = components.filter((c) => c.tag === line.id).length;
            const def = CATALOG[line.type];
            return (
              <button
                key={line.id}
                className="palette-item"
                disabled={used >= line.count}
                onClick={() => addIssued(line)}
              >
                <svg viewBox={`-8 -8 ${def.width + 16} ${def.height + 16}`}>
                  <ComponentShape type={line.type} />
                </svg>
                <span>{line.name}</span>
                {used >= line.count && <span className="note">All in use</span>}
              </button>
            );
          })}
        </div>
      </aside>
    );
  }

  // Free experimenting: everything is on the shelf
  return (
    <aside className="palette">
      <h2>Apparatus</h2>
      <p className="hint">Tap an item to add it to the bench, then drag it into place.</p>
      <div className="palette-list">
        {CATALOG_LIST.map((def) => (
          <button
            key={def.type}
            className="palette-item"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('application/vlabx', def.type);
              e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => addFree(def)}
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