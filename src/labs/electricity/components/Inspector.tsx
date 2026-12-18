import { CATALOG } from '../catalog';
import { useBench } from '../benchStore';
import { WIRE_COLORS } from '../bench-utils';
import { describePort } from '../geometry';
import { solveCircuit } from '../solver';
import { ValueEditor } from '../../../shared/ValueEditor';
import { formatValue } from '../../../shared/units';

export function Inspector() {
  const components = useBench((s) => s.components);
  const wires = useBench((s) => s.wires);
  const selectedId = useBench((s) => s.selectedId);
  const setValue = useBench((s) => s.setValue);
  const toggleSwitch = useBench((s) => s.toggleSwitch);
  const repairBulb = useBench((s) => s.repairBulb);
  const setWireColor = useBench((s) => s.setWireColor);
  const removeSelected = useBench((s) => s.removeSelected);
  const clearBench = useBench((s) => s.clearBench);

  const result = solveCircuit(components, wires);
  const selectedComponent = components.find((c) => c.id === selectedId);
  const selectedWire = wires.find((w) => w.id === selectedId);

  return (
    <aside className="inspector">
      <h2>Inspector</h2>

      {selectedComponent && (
        <>
          <p><strong>{CATALOG[selectedComponent.type].name}</strong></p>
          {CATALOG[selectedComponent.type].props.map((p) => {
            const key = selectedComponent.id + p.key;
            if (selectedComponent.hidden?.includes(p.key)) {
              return (
                <div className="field" key={key}>
                  <label>{p.label}</label>
                  <p className="hint">Unknown. Find it by experiment.</p>
                </div>
              );
            }
            if (selectedComponent.fixed?.includes(p.key)) {
              return (
                <div className="field" key={key}>
                  <label>{p.label}</label>
                  <p className="fixed-value">
                    {formatValue(selectedComponent.values[p.key], p.quantity)} <span>(fixed)</span>
                  </p>
                </div>
              );
            }
            return (
              <ValueEditor
                key={key}
                label={p.label}
                quantity={p.quantity}
                value={selectedComponent.values[p.key]}
                min={p.min}
                max={p.max}
                onChange={(v) => setValue(selectedComponent.id, p.key, v)}
              />
            );
          })}
          {selectedComponent.type === 'switch' && (
            <button className="btn" onClick={() => toggleSwitch(selectedComponent.id)}>
              {selectedComponent.closed ? 'Open the switch' : 'Close the switch'}
            </button>
          )}
          {(selectedComponent.type === 'bulb' || selectedComponent.type === 'fuse') &&
            selectedComponent.blown && (
              <button className="btn" onClick={() => repairBulb(selectedComponent.id)}>
                Replace {selectedComponent.type}
              </button>
            )}
          <button className="btn danger" onClick={removeSelected}>Delete</button>
        </>
      )}

      {selectedWire && (
        <>
          <p><strong>Connecting wire</strong></p>
          <p className="hint">
            {describePort(components, selectedWire.from)} → {describePort(components, selectedWire.to)}
          </p>
          <div className="swatches">
            {WIRE_COLORS.map((col) => (
              <button
                key={col.hex}
                title={col.name}
                className={'swatch' + (selectedWire.color === col.hex ? ' active' : '')}
                style={{ background: col.hex }}
                onClick={() => setWireColor(selectedWire.id, col.hex)}
              />
            ))}
          </div>
          <button className="btn danger" onClick={removeSelected}>Delete wire</button>
        </>
      )}

      {!selectedComponent && !selectedWire && (
        <p className="hint">
          Select apparatus or a wire to see its details. To connect a wire, drag from one orange
          terminal to another.
        </p>
      )}

      <hr className="divider" />
      <h2>Circuit status</h2>
      {result.warnings.length === 0 ? (
        <p className="hint">No problems detected.</p>
      ) : (
        result.warnings.map((w) => (
          <p key={w} className="warning">{w}</p>
        ))
      )}

      <hr className="divider" />
      <p className="hint">{components.length} item(s), {wires.length} wire(s)</p>
      <button className="btn" onClick={clearBench} disabled={components.length === 0}>
        Clear bench
      </button>
    </aside>
  );
}