import type { ComponentType } from '../catalog';

export interface ShapeState {
  closed?: boolean;  // switch
  needle?: number;   // meters: needle position, 0 to 1
  glow?: number;     // bulb: power / rated power
  blown?: boolean;   // bulb, fuse
  slide?: number;    // wire on a metre rule: where the sliding contact is, 0 to 1
}

const ink = '#1f2937';
const sw = 2.5;

function Meter({ letter, needle, centerZero }: { letter: string; needle?: number; centerZero?: boolean }) {
  const f = Math.max(-0.08, Math.min(1.04, needle ?? 0));
  const angle = -50 + f * 100;
  return (
    <g stroke={ink} strokeWidth={sw} fill="none" strokeLinecap="round">
      <line x1={0} y1={40} x2={11} y2={40} />
      <line x1={79} y1={40} x2={90} y2={40} />
      <circle cx={45} cy={40} r={34} fill="#fff" />
      <path d="M 26.6 42.6 A 24 24 0 0 1 63.4 42.6" strokeWidth={1.5} />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const a = ((-50 + t * 100) * Math.PI) / 180;
        const inner = centerZero && t === 0.5 ? 13 : 19;
        return (
          <line
            key={t}
            x1={45 + 24 * Math.sin(a)} y1={58 - 24 * Math.cos(a)}
            x2={45 + inner * Math.sin(a)} y2={58 - inner * Math.cos(a)}
            strokeWidth={1.5}
          />
        );
      })}
      <g transform={`rotate(${angle} 45 58)`}>
        <line x1={45} y1={58} x2={45} y2={36} stroke="#dc2626" strokeWidth={2} />
      </g>
      <circle cx={45} cy={58} r={3} fill={ink} />
      <text x={45} y={30} fontSize={16} fontWeight={700} textAnchor="middle" fill={ink} stroke="none">
        {letter}
      </text>
      <text x={5} y={34} fontSize={12} textAnchor="middle" fill={ink} stroke="none">+</text>
      <text x={85} y={34} fontSize={12} textAnchor="middle" fill={ink} stroke="none">−</text>
    </g>
  );
}

export function ComponentShape({ type, state = {} }: { type: ComponentType; state?: ShapeState }) {
  const common = { stroke: ink, strokeWidth: sw, fill: 'none', strokeLinecap: 'round' as const };

  switch (type) {
    case 'battery':
      return (
        <g {...common}>
          <line x1={0} y1={25} x2={42} y2={25} />
          <line x1={42} y1={8} x2={42} y2={42} />
          <line x1={58} y1={15} x2={58} y2={35} strokeWidth={6} />
          <line x1={58} y1={25} x2={100} y2={25} />
          <text x={28} y={20} fontSize={14} fill={ink} stroke="none">+</text>
          <text x={66} y={20} fontSize={14} fill={ink} stroke="none">−</text>
        </g>
      );

    case 'switch': {
      const closed = !!state.closed;
      return (
        <g {...common}>
          <line x1={0} y1={25} x2={15} y2={25} />
          <line x1={65} y1={25} x2={80} y2={25} />
          <circle cx={15} cy={25} r={3} fill={ink} />
          <circle cx={65} cy={25} r={3} fill={ink} />
          <line x1={15} y1={25} x2={closed ? 65 : 60} y2={closed ? 25 : 8} />
        </g>
      );
    }

    case 'resistor':
      return (
        <g {...common}>
          <line x1={0} y1={20} x2={25} y2={20} />
          <rect x={25} y={10} width={50} height={20} fill="#fff" />
          <line x1={75} y1={20} x2={100} y2={20} />
        </g>
      );

    case 'rheostat':
      return (
        <g {...common}>
          <line x1={0} y1={45} x2={20} y2={45} />
          <rect x={20} y={35} width={80} height={20} fill="#fff" />
          <polyline points="25,45 33,38 41,52 49,38 57,52 65,38 73,52 81,38 89,52 95,45" strokeWidth={1.5} />
          <line x1={100} y1={45} x2={120} y2={45} />
          <line x1={60} y1={0} x2={60} y2={35} />
          <polygon points="60,35 55,26 65,26" fill={ink} />
        </g>
      );

    case 'bulb': {
      const g = Math.max(0, state.glow ?? 0);
      const gv = Math.min(1, g);
      const blown = !!state.blown;
      const lit = !blown && g > 0.02;
      const glass = blown
        ? '#d6d3d1'
        : `rgb(${Math.round(255 - 2 * gv)}, ${Math.round(255 - 31 * gv)}, ${Math.round(255 - 184 * gv)})`;
      const filament = lit ? '#ea580c' : ink;
      return (
        <g {...common}>
          {lit && (
            <>
              <circle cx={30} cy={30} r={46} fill="#fde047" stroke="none" opacity={Math.min(0.35, g * 0.35)} />
              <circle cx={30} cy={30} r={34} fill="#fde047" stroke="none" opacity={Math.min(0.5, g * 0.5)} />
            </>
          )}
          <line x1={0} y1={30} x2={10} y2={30} />
          <circle cx={30} cy={30} r={20} fill={glass} />
          {blown ? (
            <>
              <line x1={16} y1={16} x2={26} y2={26} />
              <line x1={34} y1={34} x2={44} y2={44} />
              <line x1={44} y1={16} x2={34} y2={26} />
              <line x1={26} y1={34} x2={16} y2={44} />
            </>
          ) : (
            <>
              <line x1={16} y1={16} x2={44} y2={44} stroke={filament} />
              <line x1={44} y1={16} x2={16} y2={44} stroke={filament} />
            </>
          )}
          <line x1={50} y1={30} x2={60} y2={30} />
        </g>
      );
    }

    case 'fuse': {
      const blown = !!state.blown;
      return (
        <g {...common}>
          <line x1={0} y1={20} x2={15} y2={20} />
          <rect x={15} y={9} width={50} height={22} rx={3} fill={blown ? '#d6d3d1' : '#fff'} />
          {blown ? (
            <>
              <line x1={20} y1={20} x2={33} y2={20} strokeWidth={1.5} />
              <line x1={47} y1={20} x2={60} y2={20} strokeWidth={1.5} />
            </>
          ) : (
            <line x1={20} y1={20} x2={60} y2={20} strokeWidth={1.5} />
          )}
          <line x1={65} y1={20} x2={80} y2={20} />
        </g>
      );
    }

    case 'ldr':
      return (
        <g {...common}>
          <circle cx={50} cy={25} r={24} fill="#fff" />
          <line x1={0} y1={25} x2={30} y2={25} />
          <rect x={30} y={17} width={40} height={16} fill="#fff" />
          <line x1={70} y1={25} x2={100} y2={25} />
          <line x1={4} y1={4} x2={18} y2={18} strokeWidth={1.5} />
          <polyline points="10,18 18,18 18,10" strokeWidth={1.5} />
          <line x1={14} y1={2} x2={28} y2={16} strokeWidth={1.5} />
          <polyline points="20,16 28,16 28,8" strokeWidth={1.5} />
        </g>
      );

    case 'thermistor':
      return (
        <g {...common}>
          <line x1={0} y1={20} x2={25} y2={20} />
          <rect x={25} y={10} width={50} height={20} fill="#fff" />
          <line x1={75} y1={20} x2={100} y2={20} />
          <polyline points="18,36 32,36 68,4" />
        </g>
      );

    case 'resistancewire':
      return (
        <g {...common}>
          <line x1={0} y1={20} x2={15} y2={20} />
          <line x1={15} y1={20} x2={125} y2={20} stroke="#b45309" strokeWidth={4} />
          {Array.from({ length: 11 }, (_, i) => (
            <line
              key={i} x1={15 + i * 11} y1={28} x2={15 + i * 11} y2={i % 5 === 0 ? 36 : 32}
              strokeWidth={1}
            />
          ))}
          <line x1={125} y1={20} x2={140} y2={20} />
        </g>
      );

    case 'slidewire': {
      const s = Math.max(0, Math.min(1, state.slide ?? 0.5));
      const jx = 10 + s * 180;
      return (
        <g {...common}>
          {/* the metre rule */}
          <rect x={0} y={40} width={200} height={26} fill="#fef3c7" stroke="#a16207" strokeWidth={1.5} />
          {Array.from({ length: 21 }, (_, i) => (
            <line
              key={i} x1={10 + i * 9} y1={66} x2={10 + i * 9} y2={i % 5 === 0 ? 56 : 61}
              stroke="#78350f" strokeWidth={1}
            />
          ))}
          {/* the wire along the rule */}
          <line x1={0} y1={48} x2={200} y2={48} stroke="#b45309" strokeWidth={3} />
          {/* the sliding contact and its lead */}
          <line x1={100} y1={0} x2={jx} y2={40} stroke="#2563eb" strokeWidth={2} />
          <polygon points={`${jx},48 ${jx - 5},38 ${jx + 5},38`} fill="#2563eb" stroke="none" />
        </g>
      );
    }

    case 'ammeter':
      return <Meter letter="A" needle={state.needle} />;

    case 'voltmeter':
      return <Meter letter="V" needle={state.needle} />;

    case 'galvanometer':
      return <Meter letter="G" needle={state.needle} centerZero />;
  }
}