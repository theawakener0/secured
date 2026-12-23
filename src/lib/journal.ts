/**
 * Research journal — a local drafting tool for the author.
 * Entries are saved only in this browser (localStorage); nothing
 * is pre-filled and no entries are invented.
 */

interface JournalEntry {
  id: string;
  date: string;
  title: string;
  body: string;
}

const KEY = 'secured:journal';

function load(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as JournalEntry[]) : [];
  } catch {
    return [];
  }
}

function save(entries: JournalEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* storage unavailable — entries remain visible for this session only */
  }
}

export function initJournal() {
  const form = document.querySelector<HTMLFormElement>('#journal-form');
  const list = document.querySelector<HTMLElement>('#journal-list');
  const empty = document.querySelector<HTMLElement>('#journal-empty');
  const dateInput = document.querySelector<HTMLInputElement>('#journal-date');
  if (!form || !list) return;
  const listEl: HTMLElement = list;

  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  function render(entries: JournalEntry[]) {
    listEl.innerHTML = '';
    if (empty) empty.hidden = entries.length > 0;
    for (const e of entries) {
      const art = document.createElement('article');
      art.className = 'entry';
      const head = document.createElement('div');
      head.className = 'entry-head';
      const date = document.createElement('span');
      date.className = 'entry-date';
      date.textContent = e.date;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-btn';
      del.textContent = 'Delete';
      del.addEventListener('click', () => {
        const next = load().filter((x) => x.id !== e.id);
        save(next);
        render(next);
      });
      head.append(date, del);
      const h = document.createElement('h3');
      h.textContent = e.title;
      const p = document.createElement('p');
      p.className = 'entry-body';
      p.textContent = e.body;
      art.append(head, h, p);
      listEl.appendChild(art);
    }
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const date = String(fd.get('date') ?? '').trim();
    const title = String(fd.get('title') ?? '').trim();
    const body = String(fd.get('body') ?? '').trim();
    if (!title || !body) return;
    const entries = load();
    entries.unshift({ id: crypto.randomUUID(), date: date || new Date().toISOString().slice(0, 10), title, body });
    save(entries);
    render(entries);
    form.reset();
    if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
    (document.querySelector<HTMLInputElement>('#journal-entry-title'))?.focus();
  });

  render(load());
}
