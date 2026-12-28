import books from "./books";

// These choices describe fictional demonstration scenarios only. No real
// income, identity information, documents or verification are requested.
export const sponsoredBooks=books.filter(book=>!book.isFree&&Number.isFinite(book.price)&&book.price>0);

export const demoScenarios=[
  {value:"student-budget",label:"Student with a limited book budget"},
  {value:"career-transition",label:"Job seeker learning new skills"},
  {value:"limited-budget",label:"Reader with a limited book budget"},
  {value:"independent-learning",label:"Independent learner seeking support"},
];
export const demoPurposes=[
  {value:"education",label:"Education and coursework"},
  {value:"career",label:"Career and skill development"},
  {value:"personal",label:"Personal growth"},
  {value:"general",label:"General learning"},
];

export function findSponsoredBook(id) {
  return sponsoredBooks.find(book=>String(book.id)===String(id))??null;
}
export function scenarioLabel(value) {
  return demoScenarios.find(item=>item.value===value)?.label??null;
}
export function purposeLabel(value) {
  return demoPurposes.find(item=>item.value===value)?.label??null;
}
