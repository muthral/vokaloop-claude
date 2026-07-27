// src/hooks/useLocalNotebook.ts
import type { Notebook, NotebookMode } from '@/types';

const STORAGE_KEY = 'vokaloop-notebooks';

function loadAll(): Notebook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAll(notebooks: Notebook[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notebooks));
}

let localId = Date.now();

function makeDefaultContent(mode: NotebookMode) {
  const block = (word = '', audioType = 'vocabulary', lang = '') =>
    ({ type: 'audioBlock', attrs: { word, audioType, lang } });

  const makeParagraph = (b: any) => ({
    type: 'paragraph',
    content: [{ type: 'text', text: '  ' }, b, { type: 'text', text: '  ' }],
  });

  if (mode === 'custom') {
    return { type: 'doc', content: [{ type: 'paragraph', content: [] }] };
  }

  if (mode === 'translate') {
    const paragraphs: any[] = [];
    for (let i = 0; i < 5; i++) {
      const pid = `pair-${Date.now()}-${i}`;
      paragraphs.push({
        type: 'paragraph',
        content: [
          { type: 'text', text: ' ' },
          { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: 'en-US', pairId: pid } },
          { type: 'text', text: ' ' },
          { type: 'audioBlock', attrs: { word: '', audioType: 'translation', lang: 'id-ID', pairId: pid } },
          { type: 'text', text: ' ' },
        ],
      });
    }
    return { type: 'doc', content: paragraphs };
  }

  const paragraphs = Array.from({ length: 5 }, () =>
    makeParagraph(block('', 'vocabulary', 'en-US'))
  );
  return { type: 'doc', content: paragraphs };
}

export const localNotebookHelper = {
  getAll: loadAll,
  makeDefaultContent,

  create: (title: string, mode: NotebookMode = 'focus'): Notebook => {
    const all = loadAll();
    const nb: Notebook = {
      id: `local-${localId++}`,
      user_id: 'guest',
      title,
      mode,
      content: makeDefaultContent(mode),
      sourceLang: 'en-US',
      targetLang: 'id-ID',
      globalLang: 'en-US',
      is_published: false,
      is_public: false,
      share_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    saveAll([nb, ...all]);
    return nb;
  },

  update: (id: string, updates: Partial<Notebook>): Notebook => {
    const all = loadAll();
    const updated = all.map((nb) =>
      nb.id === id ? { ...nb, ...updates, updated_at: new Date().toISOString() } : nb
    );
    saveAll(updated);
    return updated.find((nb) => nb.id === id)!;
  },

  remove: (id: string) => {
    const all = loadAll().filter((nb) => nb.id !== id);
    saveAll(all);
  },
};