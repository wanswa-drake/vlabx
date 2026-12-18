const ink = '#1f2937';
const LINE = {
  stroke: ink, strokeWidth: 2, fill: 'none',
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
};

function Meter({ x, y, letter }: { x: number; y: number; letter: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={18} fill="#fff" stroke={ink} strokeWidth={2} />
      <text x={x} y={y + 6} fontSize={16} fontWeight={700} textAnchor="middle" fill={ink}>{letter}</text>
    </g>
  );
}

function Cells({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g stroke={ink} fill="none">
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <line x1={x + i * 24} y1={y - 12} x2={x + i * 24} y2={y + 12} strokeWidth={2} />
          <line x1={x + i * 24 + 10} y1={y - 7} x2={x + i * 24 + 10} y2={y + 7} strokeWidth={5} />
        </g>
      ))}
    </g>
  );
}

function RuleAndWire({ y }: { y: number }) {
  return (
    <g>
      <rect x={60} y={y + 2} width={440} height={24} fill="#fef3c7" stroke="#a16207" />
      {Array.from({ length: 21 }, (_, i) => (
        <line
          key={i} x1={70 + i * 21} y1={y + 26} x2={70 + i * 21} y2={y + (i % 5 === 0 ? 15 : 20)}
          stroke="#78350f"
        />
      ))}
      <line x1={70} y1={y} x2={490} y2={y} stroke="#b45309" strokeWidth={3} />
      <rect x={64} y={y - 8} width={12} height={16} fill="#94a3b8" stroke={ink} />
      <rect x={484} y={y - 8} width={12} height={16} fill="#94a3b8" stroke={ink} />
      <text x={70} y={y - 14} fontSize={14} textAnchor="middle" fill={ink}>A</text>
      <text x={490} y={y - 14} fontSize={14} textAnchor="middle" fill={ink}>B</text>
    </g>
  );
}

function BulbFilamentDiagram() {
  return (
    <svg viewBox="0 0 560 330" className="setup-diagram" role="img" aria-label="Circuit for the bulb filament investigation">
      <RuleAndWire y={150} />

      {/* the supply across the whole wire, with switch K */}
      <g {...LINE}>
        <polyline points="70,150 70,118" />
        <line x1={70} y1={118} x2={86} y2={92} />
        <polyline points="70,84 70,50 236,50" />
        <polyline points="282,50 490,50 490,150" />
      </g>
      <circle cx={70} cy={118} r={3} fill={ink} />
      <circle cx={70} cy={84} r={3} fill={ink} />
      <Cells x={240} y={50} n={2} />
      <text x={262} y={32} fontSize={13} textAnchor="middle" fill={ink}>Dry cells</text>
      <text x={14} y={106} fontSize={13} fill={ink}>Switch K</text>

      {/* the bulb and ammeter, between A and the sliding contact */}
      <g {...LINE}>
        <polyline points="70,150 70,250 120,250" />
        <line x1={160} y1={250} x2={242} y2={250} />
        <line x1={278} y1={250} x2={350} y2={250} />
        <polyline points="350,250 350,140" />
        <polyline points="110,250 110,300 132,300" />
        <polyline points="168,300 190,300 190,250" />
        <circle cx={140} cy={250} r={20} fill="#fff" />
        <line x1={126} y1={236} x2={154} y2={264} />
        <line x1={154} y1={236} x2={126} y2={264} />
      </g>
      <polygon points="350,152 344,140 356,140" fill={ink} />
      <Meter x={260} y={250} letter="A" />
      <Meter x={150} y={300} letter="V" />
      <text x={140} y={222} fontSize={13} textAnchor="middle" fill={ink}>Torch bulb</text>
      <text x={362} y={232} fontSize={13} fill={ink}>Sliding contact</text>
      <text x={280} y={204} fontSize={13} textAnchor="middle" fill="#78350f">Constantan wire on a metre rule</text>

      {/* lengths */}
      <g {...LINE} strokeWidth={1} stroke="#64748b">
        <line x1={70} y1={124} x2={350} y2={124} />
        <line x1={70} y1={102} x2={490} y2={102} />
      </g>
      <text x={210} y={118} fontSize={14} textAnchor="middle" fill="#334155">x</text>
      <text x={330} y={96} fontSize={14} textAnchor="middle" fill="#334155">x₀ = 1.000 m</text>
    </svg>
  );
}

function ResistivityDiagram() {
  return (
    <svg viewBox="0 0 560 300" className="setup-diagram" role="img" aria-label="Circuit for the resistivity investigation">
      <RuleAndWire y={170} />

      {/* the supply: switch K, the 2 Ω resistor and the cell, ending at A */}
      <g {...LINE}>
        <polyline points="70,170 70,50 96,50" />
        <line x1={96} y1={50} x2={140} y2={28} />
        <line x1={146} y1={50} x2={170} y2={50} />
        <rect x={170} y={42} width={60} height={16} fill="#fff" />
        <line x1={230} y1={50} x2={268} y2={50} />
        <polyline points="288,50 400,50 400,92" />
        <line x1={400} y1={128} x2={400} y2={140} />
        <path d="M400 140 Q 392 164 306 166" />
      </g>
      <circle cx={96} cy={50} r={3} fill={ink} />
      <circle cx={146} cy={50} r={3} fill={ink} />
      <Cells x={272} y={50} n={1} />
      <Meter x={400} y={110} letter="A" />
      <text x={118} y={18} fontSize={13} textAnchor="middle" fill={ink}>Switch K</text>
      <text x={200} y={34} fontSize={13} textAnchor="middle" fill={ink}>2 Ω resistor</text>
      <text x={282} y={32} fontSize={13} textAnchor="middle" fill={ink}>Dry cell</text>

      {/* the sliding contact and the voltmeter across the length l */}
      <polygon points="300,172 294,160 306,160" fill={ink} />
      <text x={318} y={152} fontSize={13} fill={ink}>Sliding contact</text>
      <g {...LINE}>
        <polyline points="70,170 70,250 150,250" />
        <polyline points="186,250 300,250 300,176" />
      </g>
      <Meter x={168} y={250} letter="V" />

      <g {...LINE} strokeWidth={1} stroke="#64748b">
        <line x1={70} y1={146} x2={300} y2={146} />
      </g>
      <text x={185} y={140} fontSize={14} textAnchor="middle" fill="#334155">l</text>
      <text x={280} y={224} fontSize={13} textAnchor="middle" fill="#78350f">Constantan wire on a metre rule</text>
    </svg>
  );
}

export function SetupDiagram({ kind }: { kind: 'bulb-filament' | 'resistivity' }) {
  return kind === 'bulb-filament' ? <BulbFilamentDiagram /> : <ResistivityDiagram />;
}