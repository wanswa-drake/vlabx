import { useLight, type LightKind } from './lightStore';

const ITEMS: { kind: LightKind; name: string; note: string }[] = [
  { kind: 'object', name: 'Illuminated object', note: 'Lit arrow, 3 cm tall' },
  { kind: 'lens', name: 'Convex lens', note: 'Focal length unknown' },
  { kind: 'screen', name: 'Screen', note: 'White card on a stand' },
];

function Icon({ kind }: { kind: LightKind }) {
  return (
    <svg viewBox="0 0 90 60">
      {kind === 'object' && (
        <g stroke="#ea580c" fill="#ea580c" strokeWidth={3}>
          <line x1={45} y1={52} x2={45} y2={20} />
          <polygon points="45,8 39,20 51,20" stroke="none" />
        </g>
      )}
      {kind === 'lens' && (
        <ellipse cx={45} cy={30} rx={9} ry={26} fill="#bae6fd" stroke="#0369a1" strokeWidth={2.5} />
      )}
      {kind === 'screen' && (
        <rect x={41} y={5} width={8} height={50} fill="#fff" stroke="#64748b" strokeWidth={2.5} />
      )}
    </svg>
  );
}

export function LightShelf() {
  const positions = useLight((s) => s.positions);
  const place = useLight((s) => s.place);

  return (
    <aside className="palette">
      <h2>Apparatus</h2>
      <p className="hint">Tap an item to put it on the optical bench, then drag it along the rail.</p>
      <div className="palette-list">
        {ITEMS.map((it) => {
          const placed = positions[it.kind] !== undefined;
          return (
            <button
              key={it.kind}
              className="palette-item"
              disabled={placed}
              onClick={() => place(it.kind)}
            >
              <Icon kind={it.kind} />
              <span>{it.name}</span>
              <span className="note">{placed ? 'On the bench' : it.note}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}