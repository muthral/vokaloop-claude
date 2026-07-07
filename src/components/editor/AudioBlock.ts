// src/components/editor/AudioBlock.ts
import { Node } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    audioBlock: {
      insertAudioBlock: (word?: string, audioType?: string) => ReturnType;
    };
  }
}

export const AudioBlock = Node.create({
  name: 'audioBlock',
  group: 'inline',
  inline: true,
  selectable: true,
  atom: true,

  addAttributes() {
    return {
      word: { default: '', parseHTML: (e) => e.getAttribute('data-word'), renderHTML: (a) => ({ 'data-word': a.word }) },
      audioType: { default: 'vocabulary', parseHTML: (e) => e.getAttribute('data-audio-type'), renderHTML: (a) => ({ 'data-audio-type': a.audioType }) },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="audio-block"]' }];
  },

  renderHTML({ node }) {
    const type = node.attrs.audioType || 'vocabulary';
    const colors: Record<string, string> = {
      vocabulary: 'bg-rose-50 border-rose-300 text-rose-800',
      translation: 'bg-blue-50 border-blue-300 text-blue-800',
      custom: 'bg-purple-50 border-purple-300 text-purple-800',
    };
    return ['span', { 'data-type': 'audio-block', class: `audio-block ${colors[type] || colors.vocabulary}`, 'data-word': node.attrs.word, 'data-audio-type': type }, node.attrs.word || '_____'];
  },

  addCommands() {
    return {
      insertAudioBlock: (word = '', audioType = 'vocabulary') => ({ commands }) => {
        return commands.insertContent({ type: 'audioBlock', attrs: { word, audioType } });
      },
    };
  },
});