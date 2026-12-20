import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Archive,
  ArrowLeft,
  Bold,
  Calendar,
  Check,
  Copy,
  Edit3,
  Eye,
  FileText,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Palette,
  Pin,
  Search,
  Strikethrough,
  Tag,
  Trash2,
  Underline,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import plusFabIcon from '@/assets/plus-fab.png';
import plusFabLightIcon from '@/assets/plus-fab-light.png';
import { useTheme } from '@/contexts/ThemeContext';
import { DEFAULT_CATEGORIES, type VaultNote } from '@/types';
import { sanitizeHtml, stripHtmlToText } from '@/utils/sanitize';
import { cn } from '@/utils/cn';
import { CustomSelect } from '@/components/common/CustomSelect';
import notesHeaderBgLight from '@/assets/notes-header-bg-light.png';
import notesHeaderBgDark from '@/assets/notes-header-bg-dark.png';

const NOTE_COLORS = [
  {
    id: 'default',
    label: 'Default',
    dot: '#94a3b8',
    surface: 'bg-white dark:bg-navy-900',
    card: 'bg-slate-100 dark:bg-navy-850',
  },
  {
    id: 'coral',
    label: 'Coral',
    dot: '#fb7185',
    surface: 'bg-rose-50 dark:bg-rose-950/35',
    card: 'bg-rose-100/70 dark:bg-rose-950/45',
  },
  {
    id: 'amber',
    label: 'Amber',
    dot: '#fbbf24',
    surface: 'bg-amber-50 dark:bg-amber-950/35',
    card: 'bg-amber-100/70 dark:bg-amber-950/45',
  },
  {
    id: 'sage',
    label: 'Sage',
    dot: '#34d399',
    surface: 'bg-emerald-50 dark:bg-emerald-950/35',
    card: 'bg-emerald-100/70 dark:bg-emerald-950/45',
  },
  {
    id: 'sky',
    label: 'Sky',
    dot: '#38bdf8',
    surface: 'bg-sky-50 dark:bg-sky-950/35',
    card: 'bg-sky-100/70 dark:bg-sky-950/45',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    dot: '#a78bfa',
    surface: 'bg-violet-50 dark:bg-violet-950/35',
    card: 'bg-violet-100/70 dark:bg-violet-950/45',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    dot: '#818cf8',
    surface: 'bg-indigo-50 dark:bg-indigo-950/35',
    card: 'bg-indigo-100/70 dark:bg-indigo-950/45',
  },
] as const;

function getNoteColor(id?: string) {
  return NOTE_COLORS.find((c) => c.id === id) ?? NOTE_COLORS[0];
}

export const NotesPage: React.FC = () => {
  const { theme } = useTheme();
  const { notes, categories, addNote, updateNote, trashNote, copyToClipboard } = useVault();

  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [isFullView, setIsFullView] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Other');
  const [tagsInput, setTagsInput] = useState('');
  const [bgColor, setBgColor] = useState<string>('default');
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

  // Sync editor fields when switching selected note or entering edit mode
  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setCategory(activeNote.category);
      setTagsInput(activeNote.tags.join(', '));
      setBgColor(activeNote.bgColor ?? 'default');
      if (isEditing && editorRef.current) {
        editorRef.current.innerHTML = sanitizeHtml(activeNote.content);
      }
    }
  }, [activeNote?.id, isEditing]);

  const triggerAutoSave = (
    noteToSave: VaultNote,
    nextTitle: string,
    nextContent: string,
    nextCategory: string,
    nextTags: string,
    nextColor: string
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
        bgColor: nextColor,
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
      bgColor: 'default',
    });
    setSelectedId(created.id);
    setMobileShowDetail(true);
    setIsEditing(true);
    setShowColorMenu(false);
  };

  const handleSelectNote = (id: string) => {
    setSelectedId(id);
    setMobileShowDetail(true);
    setIsEditing(false); // Open in clean View Mode first (like Google Keep)
    setShowColorMenu(false);
  };

  const handleColorChange = async (colorId: string) => {
    setBgColor(colorId);
    setShowColorMenu(false);
    if (!activeNote) return;
    await updateNote({
      ...activeNote,
      title,
      content: isEditing ? sanitizeHtml(editorRef.current?.innerHTML ?? activeNote.content) : activeNote.content,
      category,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      bgColor: colorId,
    });
  };

  const execFormat = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (activeNote && editorRef.current) {
      triggerAutoSave(
        activeNote,
        title,
        editorRef.current.innerHTML,
        category,
        tagsInput,
        bgColor
      );
    }
  };

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const selectedImgRef = useRef<HTMLImageElement | null>(null);

  const execAlign = (align: 'left' | 'center' | 'right') => {
    const img = selectedImgRef.current;
    if (img && editorRef.current?.contains(img)) {
      img.style.display = 'block';
      img.style.marginTop = '8px';
      img.style.marginBottom = '8px';
      img.style.marginLeft = align === 'left' ? '0' : 'auto';
      img.style.marginRight = align === 'right' ? '0' : 'auto';
      selectedImgRef.current = null;
      if (activeNote) {
        triggerAutoSave(
          activeNote,
          title,
          editorRef.current.innerHTML,
          category,
          tagsInput,
          bgColor
        );
      }
      return;
    }
    execFormat(
      align === 'left' ? 'justifyLeft' : align === 'center' ? 'justifyCenter' : 'justifyRight'
    );
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://...)');
    if (url && /^https?:\/\//i.test(url)) {
      execFormat('createLink', url);
    }
  };

  const handleInsertImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editorRef.current) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxW = 900;
            const scale = img.width > maxW ? maxW / img.width : 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(reader.result as string);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          };
          img.onerror = () => reject(new Error('Invalid image'));
          img.src = reader.result as string;
        };
        reader.onerror = () => reject(new Error('Read failed'));
        reader.readAsDataURL(file);
      });

      editorRef.current.focus();
      document.execCommand(
        'insertHTML',
        false,
        `<img src="${dataUrl}" alt="${file.name.replace(/"/g, '')}" style="max-width:100%;border-radius:12px;margin:8px 0;" />`
      );
      if (activeNote) {
        triggerAutoSave(
          activeNote,
          title,
          editorRef.current.innerHTML,
          category,
          tagsInput,
          bgColor
        );
      }
    } finally {
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const activeTheme = getNoteColor(activeNote ? bgColor : 'default');
  const plainPreviewText = activeNote
    ? stripHtmlToText(isEditing ? editorRef.current?.innerHTML ?? activeNote.content : activeNote.content)
    : '';
  const wordCount = plainPreviewText ? plainPreviewText.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className={cn('space-y-4 pb-24', !(mobileShowDetail || isFullView) && 'animate-fade-in')}>
      <div
        className={cn(
          'relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 rounded-none sm:rounded-2xl p-4 pb-8 sm:p-6 sm:pb-10 bg-cover bg-right bg-white/75 dark:bg-navy-900/80 backdrop-blur-md bg-gradient-to-r from-purple-500/5 via-transparent to-purple-500/10 dark:from-purple-950/60 dark:via-navy-900/75 dark:to-purple-900/40',
          mobileShowDetail ? 'hidden lg:block' : 'block'
        )}
        style={{ backgroundImage: `url(${theme === 'dark' ? notesHeaderBgDark : notesHeaderBgLight})` }}
      >
        <div className="relative z-10 max-w-[65%]">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Private{' '}
            <span className="bg-gradient-to-r from-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
              Notepad
            </span>
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300 leading-snug">
            A quiet, personal space for your thoughts, notes, and lists.
          </p>
        </div>
      </div>



      {/* Floating New Note Button */}
      {!mobileShowDetail && (
        <button
          type="button"
          onClick={handleNewNote}
          aria-label="New Note"
          className="fixed right-5 bottom-28 lg:bottom-8 z-30 w-11 h-11 bg-transparent flex items-center justify-center active:scale-95 transition-transform"
        >
          <img src={plusFabLightIcon} alt="Add" className="w-11 h-11 object-contain block dark:hidden" />
          <img src={plusFabIcon} alt="Add" className="w-11 h-11 object-contain hidden dark:block" />
        </button>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px] lg:h-[calc(100vh-10rem)]">
        {/* Notes Sidebar */}
        <div
          className={cn(
            'lg:col-span-4 bg-transparent lg:bg-white dark:bg-transparent lg:dark:bg-navy-900 rounded-2xl p-0 lg:p-4 flex-col min-h-0',
            mobileShowDetail ? 'hidden lg:flex' : 'flex animate-fade-in'
          )}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="w-full pl-9 pr-3 py-2.5 lg:py-2 rounded-full bg-white/85 lg:bg-slate-100 dark:bg-white/10 lg:dark:bg-navy-850 backdrop-blur-md text-xs outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowArchived((s) => !s)}
              className={cn(
                'px-3.5 py-2.5 lg:py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors',
                showArchived
                  ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
                  : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
              )}
            >
              {showArchived ? 'Viewing Archived' : 'View Archived'}
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto min-h-0">
            {filteredNotes.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">
                No {showArchived ? 'archived ' : ''}notes found.
              </p>
            ) : (
              filteredNotes.map((n) => {
                const nTheme = getNoteColor(n.bgColor);
                const isSwiped = swipedId === n.id;
                return (
                  <div key={n.id} className="relative overflow-hidden rounded-xl">
                    {/* Revealed Swipe Actions */}
                    {isSwiped && (
                    <div className="absolute inset-y-0 right-0 flex flex-col justify-center gap-1 pl-2 pr-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(n.id);
                          setIsEditing(true);
                          setMobileShowDetail(true);
                          setSwipedId(null);
                        }}
                        className="flex-1 px-3 rounded-lg bg-indigo-600 text-white flex items-center justify-center gap-1.5 text-[11px] font-medium"
                        aria-label="Edit note"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          trashNote(n.id);
                          if (selectedId === n.id) {
                            setSelectedId(null);
                            setMobileShowDetail(false);
                          }
                          setSwipedId(null);
                        }}
                        className="flex-1 px-3 rounded-lg bg-rose-600 text-white flex items-center justify-center gap-1.5 text-[11px] font-medium"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                    )}

                    <button
                      onClick={() => {
                        if (isSwiped) {
                          setSwipedId(null);
                          return;
                        }
                        handleSelectNote(n.id);
                      }}
                      onTouchStart={(e) => {
                        touchStartXRef.current = e.touches[0].clientX;
                      }}
                      onTouchEnd={(e) => {
                        if (touchStartXRef.current === null) return;
                        const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
                        touchStartXRef.current = null;
                        if (deltaX < -40) {
                          setSwipedId(n.id);
                        } else if (deltaX > 30 && isSwiped) {
                          setSwipedId(null);
                        }
                      }}
                      style={{ transform: `translateX(${isSwiped ? '-92px' : '0px'})` }}
                      className={cn(
                        'relative w-full text-left p-3.5 rounded-xl transition-transform duration-200 bg-white dark:bg-navy-900',
                        nTheme.id === 'default'
                          ? 'lg:bg-slate-100 lg:dark:bg-navy-850'
                          : nTheme.card,
                        selectedId === n.id
                          ? ''
                          : 'lg:opacity-75 lg:hover:opacity-100'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-semibold truncate">
                          {selectedId === n.id && (
                            <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                          )}
                          <span className="truncate">{n.title || 'Untitled Note'}</span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {n.pinned && <Pin className="w-3 h-3 text-indigo-500" />}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                        {stripHtmlToText(n.content) || 'Empty note'}
                      </p>
                      <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          {n.category}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(n.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Note Viewer / Editor */}
        <div
          className={cn(
            'lg:col-span-8 flex-col min-h-0 transition-colors duration-200',
            isFullView && activeNote
              ? 'fixed inset-0 !mt-0 z-[60] flex rounded-none p-4 pt-14 sm:p-8 overflow-y-auto bg-slate-100 dark:bg-navy-950'
              : mobileShowDetail && activeNote
                ? 'fixed inset-0 !mt-0 z-[60] flex animate-slide-up rounded-none p-4 pt-14 sm:p-5 overflow-y-auto bg-slate-100 dark:bg-navy-950 lg:static lg:z-auto lg:rounded-2xl lg:pt-5'
                : cn('hidden lg:flex rounded-2xl p-5', activeNote ? activeTheme.surface : 'bg-white dark:bg-navy-900')
          )}
        >
          {activeNote && (isFullView || mobileShowDetail) && (
            <div
              aria-hidden="true"
              className={cn('fixed inset-0 pointer-events-none -z-10', activeTheme.surface)}
            />
          )}
          {activeNote ? (
            <>
              {/* Top Actions Bar */}
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between pb-3">
                <div className="flex items-center justify-between gap-2 lg:justify-start">
                  <div className="flex items-center gap-2 lg:order-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (activeNote && (!activeNote.title || activeNote.title === 'Untitled Note') && !stripHtmlToText(activeNote.content)) {
                          trashNote(activeNote.id);
                          setSelectedId(null);
                        }
                        setMobileShowDetail(false);
                        setIsFullView(false);
                      }}
                      className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200/70 dark:bg-navy-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </button>
                    {isEditing && (
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {saveState === 'saving' ? 'Encrypting...' : 'Auto-saved'}
                      </span>
                    )}
                  </div>

                  {/* View Mode / Edit Mode Toggle (far right on mobile, left side on desktop) */}
                  <button
                    type="button"
                    onClick={() => setIsEditing((e) => !e)}
                    title={isEditing ? 'Switch to View Mode' : 'Switch to Edit Mode'}
                    className={cn(
                      'ml-auto lg:ml-0 lg:order-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                      isEditing
                        ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                        : 'bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/20'
                    )}
                  >
                    {isEditing ? (
                      <>
                        <Edit3 className="w-3.5 h-3.5" /> Edit Mode
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> View Mode
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-1.5 relative">

                  {/* Full View Toggle */}
                  <button
                    type="button"
                    onClick={() => setIsFullView((v) => !v)}
                    className="hidden lg:inline-flex p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500"
                    title={isFullView ? 'Exit Full View' : 'Full View'}
                  >
                    {isFullView ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>

                  {/* Background Color Picker */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowColorMenu((s) => !s)}
                      className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500"
                      title="Note Background Color"
                    >
                      <Palette className="w-4 h-4" />
                    </button>
                    {showColorMenu && (
                      <div className="absolute right-0 mt-1.5 p-2.5 rounded-2xl bg-white dark:bg-navy-800 shadow-xl grid grid-cols-4 gap-2 w-max z-30 animate-fade-in">
                        {NOTE_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleColorChange(c.id)}
                            style={{ backgroundColor: c.dot }}
                            title={c.label}
                            className="w-6 h-6 rounded-full flex items-center justify-center text-white transition-transform hover:scale-110"
                          >
                            {bgColor === c.id && <Check className="w-3.5 h-3.5" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        `${activeNote.title}\n\n${stripHtmlToText(activeNote.content)}`,
                        'Note copied'
                      )
                    }
                    className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500"
                    title="Copy Note Text"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => updateNote({ ...activeNote, pinned: !activeNote.pinned })}
                    className={cn(
                      'p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10',
                      activeNote.pinned && 'text-indigo-500 bg-indigo-500/10'
                    )}
                    title="Pin Note"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateNote({ ...activeNote, archived: !activeNote.archived });
                      setSelectedId(null);
                    }}
                    className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-400"
                    title={activeNote.archived ? 'Unarchive' : 'Archive'}
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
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

              {isEditing ? (
                <>
                  {/* Edit Title & Metadata */}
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
                        tagsInput,
                        bgColor
                      );
                    }}
                    placeholder="Note title..."
                    className="text-xl font-bold bg-transparent outline-none py-2.5 text-slate-900 dark:text-white"
                  />

                  <div className="flex flex-col xl:flex-row xl:items-center gap-2 mb-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <CustomSelect
                        size="sm"
                        value={category}
                        onChange={(next) => {
                          setCategory(next);
                          triggerAutoSave(
                            activeNote,
                            title,
                            editorRef.current?.innerHTML ?? '',
                            next,
                            tagsInput,
                            bgColor
                          );
                        }}
                        options={allCategories.map((c) => ({ value: c, label: c }))}
                        className="w-36 shrink-0"
                      />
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
                            next,
                            bgColor
                          );
                        }}
                        placeholder="Tags (comma-separated)"
                        className="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 text-xs outline-none"
                      />
                    </div>

                    {/* Formatting Toolbar */}
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/5 shrink-0">
                    <button
                      type="button"
                      onClick={() => execFormat('bold')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Bold"
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('italic')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Italic"
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('underline')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Underline"
                    >
                      <Underline className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('strikeThrough')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Strikethrough"
                    >
                      <Strikethrough className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                    <button
                      type="button"
                      onClick={() => execFormat('formatBlock', '<h1>')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Heading 1"
                    >
                      <Heading1 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('formatBlock', '<h2>')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Heading 2"
                    >
                      <Heading2 className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                    <button
                      type="button"
                      onClick={() => execFormat('insertUnorderedList')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Bullet List"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('insertOrderedList')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Numbered List"
                    >
                      <ListOrdered className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                    <button
                      type="button"
                      onClick={() => execAlign('left')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Align Left"
                    >
                      <AlignLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execAlign('center')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Align Center"
                    >
                      <AlignCenter className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execAlign('right')}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Align Right"
                    >
                      <AlignRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleInsertLink}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Insert Link"
                    >
                      <LinkIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-navy-800"
                      title="Insert Image"
                    >
                      <ImagePlus className="w-4 h-4" />
                    </button>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleInsertImage}
                      className="hidden"
                    />
                    </div>
                  </div>

                  {/* Editable Area */}
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onClick={(e) => {
                      selectedImgRef.current = e.target instanceof HTMLImageElement ? e.target : null;
                    }}
                    onInput={() => {
                      if (editorRef.current) {
                        triggerAutoSave(
                          activeNote,
                          title,
                          editorRef.current.innerHTML,
                          category,
                          tagsInput,
                          bgColor
                        );
                      }
                    }}
                    className="cm-editor-content flex-1 min-h-[340px] p-4 rounded-xl bg-black/5 dark:bg-black/20 text-sm overflow-y-auto [-webkit-tap-highlight-color:transparent] [&_img]:max-w-full sm:[&_img]:max-w-[420px] [&_img]:max-h-[260px] [&_img]:w-auto [&_img]:h-auto [&_img]:object-contain [&_img]:rounded-xl [&_img]:my-2"
                  />
                </>
              ) : (
                /* Clean Google Keep-style View Mode */
                <div
                  onDoubleClick={() => setIsEditing(true)}
                  className="flex-1 flex flex-col min-h-0 overflow-y-auto py-2 select-none touch-manipulation [-webkit-tap-highlight-color:transparent]"
                >
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                    {activeNote.title || 'Untitled Note'}
                  </h2>

                  <div className="flex flex-wrap items-center gap-1.5 mb-5">
                    <span className="px-2.5 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 text-[11px] font-medium">
                      {activeNote.category}
                    </span>
                    {activeNote.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[11px] font-medium"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div
                    className="cm-editor-content flex-1 text-sm leading-relaxed text-slate-800 dark:text-slate-100 [&_img]:max-w-full sm:[&_img]:max-w-[420px] [&_img]:max-h-[260px] [&_img]:w-auto [&_img]:h-auto [&_img]:object-contain [&_img]:rounded-xl [&_img]:my-2"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(activeNote.content) }}
                  />
                </div>
              )}

              {/* Footer Metadata */}
              <div className="pt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {wordCount} word(s) • {plainPreviewText.length} chars
                </span>
                <span>Updated {new Date(activeNote.updatedAt).toLocaleString()}</span>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold">Select or create a private note</h3>
              <p className="text-xs text-slate-500 max-w-xs">
                Click any note to view it cleanly, or press Edit to format text and pick custom note
                background colors.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
