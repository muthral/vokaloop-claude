export function parseAudioBlocks(content: any): string[] {
  if (!content || !content.content) return [];

  const words: string[] = [];
  const translations: string[] = [];

  function traverse(node: any) {
    if (node.type === 'audioBlock' && node.attrs?.word) {
      const type = node.attrs.audioType || 'vocabulary';
      if (type === 'translation') {
        translations.push(node.attrs.word);
      } else {
        words.push(node.attrs.word);
      }
    }
    if (node.content) {
      node.content.forEach(traverse);
    }
  }

  traverse(content);

  const result: string[] = [];
  const max = Math.max(words.length, translations.length);
  for (let i = 0; i < max; i++) {
    if (words[i]) result.push(words[i]);
    if (translations[i]) result.push(translations[i]);
  }

  return result.length > 0 ? result : words;
}

