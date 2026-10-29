import { useLight, type LightKind } from './lightStore';
import { thinLens } from './optics';
import { ValueEditor } from '../../components/ValueEditor';

const NAMES: Record<LightKind, string> = { object: 'Object', lens: 'Lens', screen: 'Screen' };

export function LightPanel() {
  const positions = useLight((s) => s.positions);
  const focalLength = useLight((s) => s.focalLength);
  const showRays = useLight((s) => s.showRays);
  const teacherView = useLight((s) => s.teacherView);
  const remove = useLight((s) => s.remove);
  const setFocalLength = useLight((s) => s.setFocalLength);
  const setShowRays = useLight((s) => s.setShowRays);
  const setTeacherView = useLight((s) => s.setTeacherView);
  const reset = useLight((s) => s.reset);

  const placed = Object.keys(positions) as LightKind[];
  const xo = positions.object;
  const xl = positions.lens;
  const u = xo !== undefined && xl !== undefined ? xl - xo : 0;
  const image = u > 0 ? thinLens(u, focalLength * 100) : null;

  return (
    <aside className="inspector">
      <h2>Readings</h2>
      <p className="hint">Position of each item, read where its red index mark meets the scale.</p>
      {placed.length === 0 ? (
        <p className="hint">Nothing on the rail yet.</p>
      ) : (
        placed.map((kind) => (
          <div key={kind} className="readout-row">
            <span>{NAMES[kind]}</span>
            <strong>{(positions[kind] ?? 0).toFixed(1)} cm</strong>
            <button className="link" onClick={() => remove(kind)}>Remove</button>
          </div>
        ))
      )}

      <hr className="divider" />
      <label className="check">
        <input type="checkbox" checked={showRays} onChange={(e) => setShowRays(e.target.checked)} />
        Show rays and focal points
      </label>
      <label className="check">
        <input type="checkbox" checked={teacherView} onChange={(e) => setTeacherView(e.target.checked)} />
        Teacher view
      </label>

      {teacherView && (
        <>
          <ValueEditor
            key="focal"
            label="Lens focal length"
            quantity="length"
            value={focalLength}
            min={0.02}
            max={0.5}
            onChange={setFocalLength}
          />
          {image && image.kind === 'real' && (
            <p className="hint">
              Object distance u = {u.toFixed(1)} cm. Image distance v = {image.v.toFixed(1)} cm.
              Magnification = {image.m.toFixed(2)} (real, inverted).
            </p>
          )}
          {image && image.kind === 'virtual' && (
            <p className="hint">
              The object is inside the focal length, so the image is virtual and cannot be
              caught on a screen.
            </p>
          )}
        </>
      )}

      <hr className="divider" />
      <button className="btn" onClick={reset} disabled={placed.length === 0}>Clear bench</button>
    </aside>
  );
}