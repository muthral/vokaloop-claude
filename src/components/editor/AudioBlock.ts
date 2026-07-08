// src/components/editor/AudioBlock.ts
import { Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import AudioBlockView from './AudioBlockView';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    audioBlock: {
      insertAudioBlock: (audioType?: string, lang?: string) => ReturnType;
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
      word: { default: '' },
      audioType: { default: 'vocabulary' },
      lang: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'audio-block' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['audio-block', HTMLAttributes];
  },

  addNodeView() {
    return ReactNodeViewRenderer(AudioBlockView);
  },

  addCommands() {
    return {
      insertAudioBlock:
        (audioType = 'vocabulary', lang = '') =>
        ({ commands }) => {
          return commands.insertContent({
            type: 'audioBlock',
            attrs: { word: '', audioType, lang },
          });
        },
    };
  },
});