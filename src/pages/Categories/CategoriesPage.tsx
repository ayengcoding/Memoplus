import React, { useState } from 'react';
import {
  Briefcase,
  Check,
  Code2,
  Film,
  FolderKanban,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers,
  Mail,
  Music,
  Palette,
  Plane,
  Plus,
  RotateCcw,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { DEFAULT_CATEGORIES } from '@/types';

const DEFAULT_CATEGORY_COLORS_STORAGE_KEY = 'memoplus_default_category_colors';

const BUILTIN_DEFAULT_COLORS: Record<string, string> = {
  'Social Media': '#ec4899',
  'Email Accounts': '#3b82f6',
  Banking: '#10b981',
  Work: '#6366f1',
  Education: '#8b5cf6',
  Entertainment: '#ef4444',
  Shopping: '#f59e0b',
  Gaming: '#a855f7',
  Development: '#06b6d4',
  Other: '#64748b',
};

const getCategoryIcon = (catName: string) => {
  const key = catName.trim().toLowerCase();
  if (key.includes('social')) return Share2;
  if (key.includes('email') || key.includes('mail')) return Mail;
  if (key.includes('bank') || key.includes('finance') || key.includes('crypto')) return Landmark;
  if (key.includes('work') || key.includes('job') || key.includes('office')) return Briefcase;
  if (key.includes('edu') || key.includes('school') || key.includes('study')) return GraduationCap;
  if (key.includes('entertain') || key.includes('movie') || key.includes('video')) return Film;
  if (key.includes('shop') || key.includes('store') || key.includes('buy')) return ShoppingBag;
  if (key.includes('gam')) return Gamepad2;
  if (key.includes('dev') || key.includes('code') || key.includes('tech')) return Code2;
  if (key.includes('travel') || key.includes('flight') || key.includes('trip')) return Plane;
  if (key.includes('health') || key.includes('med')) return HeartPulse;
  if (key.includes('music') || key.includes('audio')) return Music;
  if (key === 'other') return Layers;
  return FolderKanban;
};

const CATEGORY_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#3b82f6',
  '#64748b',
];

const loadDefaultColorOverrides = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(DEFAULT_CATEGORY_COLORS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
};

export const CategoriesPage: React.FC = () => {
  const { categories, credentials, notes, documents, addCustomCategory, deleteCustomCategory } =
    useVault();
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');

  const [defaultColorOverrides, setDefaultColorOverrides] = useState<Record<string, string>>(
    loadDefaultColorOverrides
  );
  const [editingDefaultCat, setEditingDefaultCat] = useState<string | null>(null);
  const [editingDefaultColor, setEditingDefaultColor] = useState('#6366f1');

  const getDefaultColor = (catName: string) =>
    defaultColorOverrides[catName] || BUILTIN_DEFAULT_COLORS[catName] || '#6366f1';

  const saveDefaultColorOverride = (catName: string, nextColor: string | null) => {
    setDefaultColorOverrides((prev) => {
      const updated = { ...prev };
      if (nextColor) {
        updated[catName] = nextColor;
      } else {
        delete updated[catName];
      }
      try {
        localStorage.setItem(DEFAULT_CATEGORY_COLORS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  };

  const countItems = (catName: string) => {
    const c = credentials.filter((x) => !x.deletedAt && x.category === catName).length;
    const n = notes.filter((x) => !x.deletedAt && x.category === catName).length;
    const d = documents.filter((x) => !x.deletedAt && x.category === catName).length;
    return c + n + d;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addCustomCategory(name.trim(), color);
    setName('');
    setColor('#6366f1');
    setShowAddModal(false);
  };

  const closeModal = () => {
    setShowAddModal(false);
    setName('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize credentials, notes, and documents across built-in and custom categories
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEFAULT_CATEGORIES.map((cat) => {
          const Icon = getCategoryIcon(cat);
          const catColor = getDefaultColor(cat);
          return (
            <div
              key={cat}
              className="relative overflow-hidden p-4 rounded-2xl bg-white/65 dark:bg-navy-900/50 backdrop-blur-md flex items-center justify-between gap-2"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(135deg, ${catColor}24 0%, ${catColor}0d 55%, ${catColor}30 100%)`,
                }}
              />
              <div className="relative z-10 flex items-center gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: catColor }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{cat}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{countItems(cat)} item(s)</p>
                </div>
              </div>
              <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] px-2 py-0.5 rounded bg-white/60 dark:bg-navy-800/80 text-slate-600 dark:text-slate-300">
                  Default
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDefaultCat(cat);
                    setEditingDefaultColor(catColor);
                  }}
                  className="p-1.5 rounded-lg hover:bg-white/60 dark:hover:bg-navy-800/80 text-slate-500 dark:text-slate-400 hover:text-indigo-500 transition-colors"
                  title="Edit color"
                  aria-label={`Edit color for ${cat}`}
                >
                  <Palette className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {categories.map((cat) => {
          const Icon = getCategoryIcon(cat.name);
          return (
            <div
              key={cat.id}
              className="relative overflow-hidden p-4 rounded-2xl bg-white/65 dark:bg-navy-900/50 backdrop-blur-md flex items-center justify-between"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(135deg, ${cat.color}24 0%, ${cat.color}0d 55%, ${cat.color}30 100%)`,
                }}
              />
              <div className="relative z-10 flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: cat.color }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{cat.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{countItems(cat.name)} item(s)</p>
                </div>
              </div>
              <button
                onClick={() => deleteCustomCategory(cat.id)}
                className="relative z-10 p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 dark:text-slate-400 hover:text-rose-500"
                title="Delete category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {editingDefaultCat && (
        <div
          className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm sm:p-4"
          onClick={() => setEditingDefaultCat(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Edit Category Color</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{editingDefaultCat}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDefaultCat(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 transition-colors"
                style={{ backgroundColor: editingDefaultColor }}
              >
                {(() => {
                  const PreviewIcon = getCategoryIcon(editingDefaultCat);
                  return <PreviewIcon className="w-4 h-4" />;
                })()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{editingDefaultCat}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {countItems(editingDefaultCat)} item(s)
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Background Color
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {CATEGORY_COLORS.map((swatch) => {
                  const selected = editingDefaultColor === swatch;
                  return (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setEditingDefaultColor(swatch)}
                      aria-label={`Select color ${swatch}`}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-white transition-transform ${selected
                          ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                        }`}
                      style={{ backgroundColor: swatch }}
                    >
                      {selected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  saveDefaultColorOverride(editingDefaultCat, null);
                  setEditingDefaultCat(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Default
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDefaultCat(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveDefaultColorOverride(editingDefaultCat, editingDefaultColor);
                    setEditingDefaultCat(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                >
                  Save Color
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm sm:p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Add Category</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose a name and background color
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-5">
              {/* Live Preview */}
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 transition-colors"
                  style={{ backgroundColor: color }}
                >
                  {(() => {
                    const PreviewIcon = getCategoryIcon(name);
                    return <PreviewIcon className="w-4 h-4" />;
                  })()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {name.trim() || 'Category Name'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">0 item(s)</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Gaming, Travel, Subscriptions"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Background Color
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {CATEGORY_COLORS.map((swatch) => {
                    const selected = color === swatch;
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setColor(swatch)}
                        aria-label={`Select color ${swatch}`}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-white transition-transform ${selected
                            ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                            : 'opacity-80 hover:opacity-100 hover:scale-105'
                          }`}
                        style={{ backgroundColor: swatch }}
                      >
                        {selected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
