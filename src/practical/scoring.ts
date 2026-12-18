import type { Column, Row } from '../labbook/labbookStore';
import type { PaperData } from '../labbook/paperStore';
import type { Task } from '../labbook/tasks';
import { columnValues } from '../labbook/table';
import { checkTable } from '../labbook/tableCheck';
import { mark, type MarkItem } from '../labbook/paper';
import type { PracticalItem } from './items';
import type { Report } from './report';
import { checkMethod, checkPlan, checkWriteUp } from './reportCheck';
import { checkAnswer } from './answerCheck';

export interface Section {
  label: string;
  score: number;
  max: number;
  items: MarkItem[];
}

export interface Summary {
  sections: Section[];
  score: number;
  max: number;
}

interface Input {
  item: PracticalItem;
  report: Report;
  secrets: Record<string, number>;
  columns: Column[];
  rows: Row[];
  task: Task;
  paper: PaperData;
}

// Marks the whole practical report, part by part, in the order of the guide
export function summarise(inp: Input): Summary {
  const sections: Section[] = [];

  sections.push({ label: 'Aim, variables and hypothesis', ...checkPlan(inp.item, inp.report) });
  sections.push({ label: 'Apparatus and procedure', ...checkMethod(inp.item, inp.report) });
  sections.push({ label: 'Table of results', ...checkTable(inp.columns, inp.rows, inp.task) });

  // The graph: the same readings, drawn by the student on graph paper
  const cols = inp.columns.map((c) => ({ ...c, calculated: false }));
  if (cols.length < 2) {
    sections.push({
      label: 'Graph and slope', score: 0, max: 21,
      items: [{ label: 'Graph', marks: 0, max: 21, note: 'No graph could be marked: the table needs two columns.' }],
    });
  } else {
    const table = inp.rows.map((r) => columnValues(cols, r));
    const xCol = cols.find((c) => c.id === inp.paper.xColId) ?? cols[0];
    const yCol = cols.find((c) => c.id === inp.paper.yColId) ?? cols[1];
    const xi = cols.indexOf(xCol);
    const yi = cols.indexOf(yCol);
    const data: { x: number; y: number }[] = [];
    for (const vals of table) {
      const x = vals[xi]?.value;
      const y = vals[yi]?.value;
      if (x !== null && x !== undefined && y !== null && y !== undefined) data.push({ x, y });
    }
    const g = mark({
      xCol: { name: xCol.name, unit: xCol.unit },
      yCol: { name: yCol.name, unit: yCol.unit },
      xTitle: inp.paper.xTitle, yTitle: inp.paper.yTitle, graphTitle: inp.paper.graphTitle,
      xAxis: inp.paper.xAxis, yAxis: inp.paper.yAxis, marks: inp.paper.marks, data,
      points: inp.paper.points, line: inp.paper.line, tri: inp.paper.tri,
      answer: inp.paper.answer, answerUnit: inp.paper.answerUnit, intercept: inp.paper.intercept,
    });
    sections.push({ label: 'Graph and slope', ...g });
  }

  sections.push({
    label: 'Final answer',
    ...checkAnswer(inp.item.answer, inp.secrets, inp.report.value, inp.report.unit),
  });
  sections.push({ label: 'Errors, precautions and conclusion', ...checkWriteUp(inp.item, inp.report) });

  return {
    sections,
    score: sections.reduce((a, s) => a + s.score, 0),
    max: sections.reduce((a, s) => a + s.max, 0),
  };
}