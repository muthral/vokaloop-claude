// src/components/editor/AudioBlock.ts
import { Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import AudioBlockView from './AudioBlockView';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    audioBlock: {
      insertAudioBlock: (audioType?: string, lang?: string) => ReturnType;
      deletePairedBlock: () => ReturnType;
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
      pairId: { default: '' },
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
            attrs: { word: '', audioType, lang, pairId: '' },
          });
        },
      deletePairedBlock:
        () =>
        ({ state, commands }) => {
          const { selection } = state;
          const { $from } = selection;
          const node = $from.nodeBefore;
          
          if (node && node.type.name === 'audioBlock' && node.attrs.pairId) {
            const pairId = node.attrs.pairId;
            let pos = -1;
            state.doc.descendants((n, p) => {
              if (n.type.name === 'audioBlock' && n.attrs.pairId === pairId && p !== $from.pos - 1) {
                pos = p;
              }
            });
            
            if (pos > -1) {
              commands.deleteRange({ from: pos, to: pos + 1 });
            }
          }
          
          return commands.deleteSelection();
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () => this.editor.commands.deletePairedBlock(),
      Delete: () => this.editor.commands.deletePairedBlock(),
    };
  },
});