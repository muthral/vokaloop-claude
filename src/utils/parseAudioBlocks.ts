// src/utils/parseAudioBlocks.ts

export interface AudioWord {
  word: string;
  lang?: string;
}

export function parseAudioBlocks(content: any): AudioWord[] {
  if (!content || !content.content) return [];

  const words: AudioWord[] = [];
  const translations: AudioWord[] = [];

  function traverse(node: any) {
    if (node.type === 'audioBlock') {
      const word = node.attrs?.word || '';
      const lang = node.attrs?.lang || '';
      const type = node.attrs?.audioType || 'vocabulary';

      if (word.trim()) {
        const audioWord: AudioWord = { word: word.trim(), lang: lang || undefined };
        if (type === 'translation') {
          translations.push(audioWord);
        } else {
          words.push(audioWord);
        }
      }
    }
    if (node.content) {
      node.content.forEach(traverse);
    }
  }

  traverse(content);

  // Interleave untuk mode translate
  const result: AudioWord[] = [];
  const max = Math.max(words.length, translations.length);
  for (let i = 0; i < max; i++) {
    if (words[i]) result.push(words[i]);
    if (translations[i]) result.push(translations[i]);
  }

  return result.length > 0 ? result : words;
}