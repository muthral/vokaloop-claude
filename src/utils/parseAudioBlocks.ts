// src/utils/parseAudioBlocks.ts

export function parseAudioBlocks(content: any): string[] {
  if (!content || !content.content) return [];
  const words: string[] = [];
  function traverse(node: any) {
    if (node.type === 'audioBlock' && node.attrs?.word) {
      words.push(node.attrs.word);
    }
    if (node.content) node.content.forEach(traverse);
  }
  traverse(content);
  return words;
}