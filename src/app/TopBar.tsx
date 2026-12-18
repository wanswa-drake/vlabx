interface Props {
  inSession: boolean;
  onChooser: () => void;
  onBook: () => void;
}

export function TopBar({ inSession, onChooser, onBook }: Props) {
  return (
    <header className="topbar">
      <div className="brand">
        VLabX <span>Virtual Laboratory</span>
      </div>
      <nav className="tabs">
        <span className="level-chip">UCE · S1–S4</span>
        <button className="tab active">Physics</button>
        <button className="tab" disabled>Chemistry <em>Coming soon</em></button>
        <button className="tab" disabled>Biology <em>Coming soon</em></button>
        {!inSession && (
          <>
            <button className="tab item-btn" onClick={onChooser}>Start a practical</button>
            <button className="tab book-btn" onClick={onBook}>Lab book</button>
          </>
        )}
      </nav>
    </header>
  );
}