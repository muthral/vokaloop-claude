// src/components/editor/AudioBlockView.tsx
import { NodeViewWrapper } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';

const FLAGS: Record<string, string> = {
  'en-US': '🇺🇸',
  'de-DE': '🇩🇪',
  'zh-CN': '🇨🇳',
  'ja-JP': '🇯🇵',
  'id-ID': '🇮🇩',
  'es-ES': '🇪🇸',
  'fr-FR': '🇫🇷',
  'it-IT': '🇮🇹',
  'ru-RU': '🇷🇺',
  'ar-SA': '🇸🇦',
  'ko-KR': '🇰🇷',
  'pt-BR': '🇧🇷',
};

export default function AudioBlockView(props: any) {
  const { node, updateAttributes } = props;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(node.attrs.word || '');
  const inputRef = useRef<HTMLInputElement>(null);

  const type = node.attrs.audioType || 'vocabulary';
  const lang = node.attrs.lang || '';
  const colors: Record<string, string> = {
    vocabulary: 'bg-gray-100/70 border-gray-300 text-gray-800 dark:bg-[#3a2f28] dark:border-[#5a4f48] dark:text-gray-200',
    translation: 'bg-blue-100/70 border-blue-300 text-blue-800 dark:bg-[#1e2a3a] dark:border-[#3a4a5a] dark:text-blue-200',
    custom: 'bg-purple-100/70 border-purple-300 text-purple-800 dark:bg-[#2a1e3a] dark:border-[#5a3a6a] dark:text-purple-200',
  };

  // Sinkronkan state text dengan node.attrs.word
  useEffect(() => {
    setText(node.attrs.word || '');
  }, [node.attrs.word]);

  const handlePlay = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const w = node.attrs.word || text;
    if (!w) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(w);
    if (lang) u.lang = lang;
    window.speechSynthesis.speak(u);
  }, [node.attrs.word, text, lang]);

  const startEdit = useCallback(() => {
    setEditing(true);
    setText(node.attrs.word || '');
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [node.attrs.word]);

  const saveEdit = useCallback(() => {
    setEditing(false);
    if (text !== node.attrs.word) {
      updateAttributes({ word: text });
    }
  }, [text, node.attrs.word, updateAttributes]);

  return (
    <NodeViewWrapper
      as="span"
      className={`audio-block-wrapper inline-flex items-center gap-1 mx-0.5 border rounded px-2 py-0.5 text-sm select-none align-middle cursor-pointer ${colors[type] || colors.vocabulary}`}
      style={{ verticalAlign: 'middle', height: '26px', lineHeight: '22px', boxSizing: 'border-box', position: 'relative', top: '-2px' }}
    >
      {editing ? (
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={saveEdit}
          onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); }}
          className="bg-transparent border-none outline-none text-sm p-0 m-0 text-inherit"
          style={{ minWidth: '40px', maxWidth: '150px', height: '22px', lineHeight: '22px' }}
          aria-label="Audio block word"
        />
      ) : (
        <span onClick={startEdit} className="min-w-[40px] cursor-text">
          {node.attrs.word || '_____'}
        </span>
      )}
      {lang && <span className="text-xs">{FLAGS[lang] || '🌐'}</span>}
      <button onClick={handlePlay} className="text-current opacity-50 hover:opacity-100 text-[10px] flex-shrink-0 p-0 leading-none" title="Preview">
        ▶
      </button>
    </NodeViewWrapper>
  );
}