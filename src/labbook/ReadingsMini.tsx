import { useBook } from './labbookStore';

// A read-only copy of the student's readings, shown beside the graph paper
export function ReadingsMini() {
  const { columns, rows } = useBook();
  return (
    <div className="readings-mini">
      <h3>Your readings</h3>
      {columns.length === 0 ? (
        <p className="hint">Your table is empty. Go back to step 3 to record your results.</p>
      ) : (
        <table className="book-table compact">
          <thead>
            <tr>
              <th>#</th>
              {columns.map((c) => (
                <th key={c.id}>{c.name || '?'}{c.unit && ` (${c.unit})`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td>{i + 1}</td>
                {columns.map((c) => (
                  <td key={c.id}>{r.cells[c.id] ?? ''}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}