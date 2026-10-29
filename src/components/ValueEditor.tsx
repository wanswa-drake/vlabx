import { useState } from 'react';
import { UNITS, bestUnitIndex, formatValue, type Quantity } from '../units';

interface Props {
  label: string;
  quantity: Quantity;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function ValueEditor({ label, quantity, value, min, max, onChange }: Props) {
  const units = UNITS[quantity];
  const [unitIdx, setUnitIdx] = useState(() => bestUnitIndex(value, quantity));
  const [text, setText] = useState(() =>
    String(Number((value / units[bestUnitIndex(value, quantity)].factor).toPrecision(6)))
  );
  const [error, setError] = useState('');

  const apply = (t: string, idx: number) => {
    const n = parseFloat(t);
    if (Number.isNaN(n)) {
      setError('Enter a number');
      return;
    }
    const si = n * units[idx].factor;
    if (si < min || si > max) {
      setError(`Allowed range: ${formatValue(min, quantity)} to ${formatValue(max, quantity)}`);
      return;
    }
    setError('');
    onChange(si);
  };

  return (
    <div className="field">
      <label>{label}</label>
      <div className="field-row">
        <input
          type="number"
          step="any"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            apply(e.target.value, unitIdx);
          }}
        />
        {units.length > 1 ? (
          <select
            value={unitIdx}
            onChange={(e) => {
              const i = Number(e.target.value);
              setUnitIdx(i);
              apply(text, i);
            }}
          >
            {units.map((u, i) => (
              <option key={u.symbol} value={i}>{u.symbol}</option>
            ))}
          </select>
        ) : (
          <span className="unit">{units[0].symbol}</span>
        )}
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}