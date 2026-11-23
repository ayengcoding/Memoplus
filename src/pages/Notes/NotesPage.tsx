import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bold,
  FileText,
  Heading1,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pin,
  Plus,
  Search,
  Star,
  Trash2,
  Underline,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { DEFAULT_CATEGORIES, type VaultNote } from '@/types';
import { sanitizeHtml, stripHtmlToText } from '@/utils/sanitize';
import { cn } from '@/utils/cn';

export const NotesPage: React.FC = () => {
  const { notes, categories, addNote, updateNote, trashNote } = useVault();

  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Other');
  const [tagsInput, setTagsInput] = useState('');
  const editorRef = useRef<HTMLDivElement | null>(null);
  const autoSaveTimer = useRef<number | null>(null);

  const allCategories = [
    ...DEFAULT_CATEGORIES,
    ...categories.map((c) => c.name).filter((n) => !DEFAULT_CATEGORIES.includes(n as never)),
  ];

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => !n.deletedAt)
      .filter((n) => (showArchived ? n.archived : !n.archived))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          stripHtmlToText(n.content).toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
      );
  }, [notes, search, showArchived]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  // Sync editor fields when switching selected note
  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setCategory(activeNote.category);
      setTagsInput(activeNote.tags.join(', '));
      if (editorRef.current && editorRef.current.innerHTML !== activeNote.content) {
        editorRef.current.innerHTML = sanitizeHtml(activeNote.content);
      }
    }
  }, [activeNote?.id]);

  const triggerAutoSave = (
    noteToSave: VaultNote,
    nextTitle: string,
    nextContent: string,
    nextCategory: string,
    nextTags: string
  ) => {
    setSaveState('saving');
    if (autoSaveTimer.current) window.clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = window.setTimeout(async () => {
      const cleanHtml = sanitizeHtml(nextContent);
      const tags = nextTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await updateNote({
        ...noteToSave,
        title: nextTitle,
        content: cleanHtml,
        category: nextCategory,
        tags,
      });
      setSaveState('saved');
    }, 550);
  };

  const handleNewNote = async () => {
    const created = await addNote({
      title: 'Untitled Note',
      content: '<p></p>',
      category: 'Other',
      tags: [],
    });
    setSelectedId(created.id);
  };

  const execFormat = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (activeNote && editorRef.current) {
      triggerAutoSave(
        activeNote,
        title,
        editorRef.current.innerHTML,
        category,
        tagsInput
      );
    }
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://...)');
    if (url && /^https?:\/\//i.test(url)) {
      execFormat('createLink', url);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Private Notepad</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            End-to-end encrypted rich-text notes with automatic saving
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowArchived((s) => !s)}
            className={cn(
              'px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors',
              showArchived
                ? 'bg-indigo-600/10 border-indigo-500/40 text-indigo-500'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-navy-900'
            )}
          >
            {showArchived ? 'Viewing Archived' : 'View Archived'}
          </button>
          <button
            onClick={handleNewNote}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" /> New Note
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[600px]">
        {/* Notes Sidebar */}
        <div className="lg:col-span-4 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col">
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-[540px]">
            {filteredNotes.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">
                No {showArchived ? 'archived ' : ''}notes found.
              </p>
            ) : (
              filteredNotes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  className={cn(
                    'w-full text-left p-3.5 rounded-xl border transition-all',
                    selectedId === n.id
                      ? 'bg-indigo-600/10 border-indigo-500/40'
                      : 'bg-slate-50 dark:bg-navy-950/60 border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate">
                      {n.title || 'Untitled Note'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {n.pinned && <Pin className="w-3 h-3 text-indigo-500" />}
                      {n.favorite && <Star className="w-3 h-3 fill-amber-400 text-amber-400" />}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-1">
                    {stripHtmlToText(n.content) || 'Empty note'}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                    <span>{n.category}</span>
                    <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Rich Text Note Editor */}
        <div className="lg:col-span-8 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          {activeNote ? (
            <>
              {/* Note Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-medium text-slate-400">
                  {saveState === 'saving' ? 'Encrypting & saving...' : 'Encrypted & saved'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateNote({ ...activeNote, pinned: !activeNote.pinned })}
                    className={cn(
                      'p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800',
                      activeNote.pinned && 'text-indigo-500 bg-indigo-500/10'
                    )}
                    title="Pin Note"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => updateNote({ ...activeNote, favorite: !activeNote.favorite })}
                    className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
                    title="Favorite"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        activeNote.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => {
                      updateNote({ ...activeNote, archived: !activeNote.archived });
                      setSelectedId(null);
                    }}
                    className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-400"
                    title={activeNote.archived ? 'Unarchive' : 'Archive'}
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      trashNote(activeNote.id);
                      setSelectedId(null);
                    }}
                    className="p-2 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
                    title="Move to Trash"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Title & Metadata */}
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  triggerAutoSave(
                    activeNote,
                    next,
                    editorRef.current?.innerHTML ?? '',
                    category,
                    tagsInput
                  );
                }}
                placeholder="Note title..."
                className="text-xl font-bold bg-transparent outline-none py-3 text-slate-900 dark:text-white"
              />

              <div className="flex flex-wrap gap-2 mb-3">
                <select
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCategory(next);
                    triggerAutoSave(
                      activeNote,
                      title,
                      editorRef.current?.innerHTML ?? '',
                      next,
                      tagsInput
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs outline-none"
                >
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => {
                    const next = e.target.value;
                    setTagsInput(next);
                    triggerAutoSave(
                      activeNote,
                      title,
                      editorRef.current?.innerHTML ?? '',
                      category,
                      next
                    );
                  }}
                  placeholder="Tags (comma-separated)"
                  className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs outline-none"
                />
              </div>

              {/* Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 mb-3">
                <button
                  type="button"
                  onClick={() => execFormat('bold')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Bold"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('italic')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Italic"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('underline')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Underline"
                >
                  <Underline className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', '<h1>')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Heading 1"
                >
                  <Heading1 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', '<h2>')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Heading 2"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                <button
                  type="button"
                  onClick={() => execFormat('insertUnorderedList')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Bullet List"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('insertOrderedList')}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Numbered List"
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleInsertLink}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800"
                  title="Insert Link"
                >
                  <LinkIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Editable Area */}
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={() => {
                  if (editorRef.current) {
                    triggerAutoSave(
                      activeNote,
                      title,
                      editorRef.current.innerHTML,
                      category,
                      tagsInput
                    );
                  }
                }}
                className="cm-editor-content flex-1 min-h-[320px] p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 text-sm overflow-y-auto"
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold">Select or create a private note</h3>
              <p className="text-xs text-slate-500 max-w-xs">
                Store recovery codes, Wi-Fi keys, software licenses, or private memos with
                client-side AES-256-GCM encryption.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

