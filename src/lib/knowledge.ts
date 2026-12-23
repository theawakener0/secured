/**
 * Knowledge check scaffold.
 *
 * AUTHOR: add questions to QUESTIONS below — no questions are invented here.
 * Format for each entry:
 *   {
 *     question: '…',
 *     options: ['…', '…', '…'],
 *     answerIndex: 0,
 *     explanation: '…',
 *   }
 * The interaction (answer, feedback, score) already works once
 * real questions are supplied.
 */

interface Question {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

const QUESTIONS: Question[] = [
  // TODO(author): add knowledge-check questions here.
];

export function initKnowledgeCheck() {
  const root = document.querySelector<HTMLElement>('#kc-root');
  if (!root) return;
  const list = root.querySelector<HTMLElement>('#kc-list');
  const scoreEl = root.querySelector<HTMLElement>('#kc-score');
  const emptyEl = root.querySelector<HTMLElement>('#kc-empty');
  if (!list) return;

  if (QUESTIONS.length === 0) {
    if (emptyEl) emptyEl.hidden = false;
    if (scoreEl) scoreEl.textContent = '0 questions added yet — by the author';
    return;
  }

  let answered = 0;
  let correct = 0;

  QUESTIONS.forEach((q, qi) => {
    const wrap = document.createElement('div');
    wrap.className = 'kc-question';
    wrap.innerHTML = `<p class="kc-qtext">${qi + 1}. ${q.question}</p>`;
    const opts = document.createElement('div');
    opts.className = 'kc-options';
    q.options.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kc-option';
      btn.textContent = `${String.fromCharCode(65 + oi)}. ${opt}`;
      btn.addEventListener('click', () => {
        if (btn.dataset.answered) return;
        opts.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
        answered++;
        const isRight = oi === q.answerIndex;
        if (isRight) correct++;
        btn.classList.add(isRight ? 'is-right' : 'is-wrong');
        (opts.children[q.answerIndex] as HTMLElement)?.classList.add('is-right');
        const expl = document.createElement('p');
        expl.className = 'kc-expl mono';
        expl.textContent = `${isRight ? 'Correct. ' : 'Not quite. '}${q.explanation}`;
        wrap.appendChild(expl);
        if (scoreEl) scoreEl.textContent = `${correct} of ${answered} correct so far`;
      });
      opts.appendChild(btn);
    });
    wrap.appendChild(opts);
    list.appendChild(wrap);
  });
}
