import type { ReactNode } from 'react';
import type { Step } from './itemStore';

export interface StepDef {
  id: Step;
  label: string;
  done: boolean;
}

interface Props {
  steps: StepDef[];
  current: Step;
  onSelect: (id: Step) => void;
  right?: ReactNode;
}

export function Stepper({ steps, current, onSelect, right }: Props) {
  return (
    <nav className="stepper">
      {steps.map((st, i) => (
        <button
          key={st.id}
          className={'step' + (current === st.id ? ' active' : '') + (st.done ? ' done' : '')}
          onClick={() => onSelect(st.id)}
        >
          <span className="step-num">{st.done ? '✓' : i + 1}</span>
          {st.label}
        </button>
      ))}
      <span className="spacer" />
      {right}
    </nav>
  );
}