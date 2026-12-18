export type Verdict = '' | 'qualified' | 'disqualified';

// The learner's practical work report, in the order of the guide:
// (a) aim, (b) variables, (c) hypothesis, (d) apparatus, (e) procedure,
// (f) data and slope, (g) sources of error, (h) precautions, (i) conclusion
export interface Report {
  aim: string;
  independent: string;
  dependent: string;
  controlled: string;
  hypothesis: string;
  apparatusList: string;
  procedure: string;
  working: string;     // the calculation of the slope and of the final value
  value: string;       // the final answer
  unit: string;
  errors: string;
  precautions: string;
  verdict: Verdict;    // is the hypothesis qualified or disqualified?
  conclusion: string;
}

export const emptyReport: Report = {
  aim: '', independent: '', dependent: '', controlled: '', hypothesis: '',
  apparatusList: '', procedure: '', working: '', value: '', unit: '',
  errors: '', precautions: '', verdict: '', conclusion: '',
};