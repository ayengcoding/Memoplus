import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { DEFAULT_CATEGORIES } from '@/types';

export const CategoriesPage: React.FC = () => {
  const { categories, credentials, notes, documents, addCustomCategory, deleteCustomCategory } =
    useVault();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');

  const countItems = (catName: string) => {
    const c = credentials.filter((x) => !x.deletedAt && x.category === catName).length;
    const n = notes.filter((x) => !x.deletedAt && x.category === catName).length;
    const d = documents.filter((x) => !x.deletedAt && x.category === catName).length;
    return c + n + d;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addCustomCategory(name, color);
    setName('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Categories</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Organize credentials, notes, and documents across built-in and custom categories
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New custom category name..."
          className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div className="flex items-center gap-2">
          {['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'].map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              aria-label={`Select color ${swatch}`}
              className={`w-7 h-7 rounded-full transition-transform ${
                color === swatch ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900' : 'opacity-75 hover:opacity-100'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEFAULT_CATEGORIES.map((cat) => (
          <div
            key={cat}
            className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
                <FolderKanban className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">{cat}</p>
                <p className="text-[11px] text-slate-500">{countItems(cat)} item(s)</p>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-500">
              Default
            </span>
          </div>
        ))}

        {categories.map((cat) => (
          <div
            key={cat.id}
            className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: cat.color }}
              >
                <FolderKanban className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">{cat.name}</p>
                <p className="text-[11px] text-slate-500">{countItems(cat.name)} item(s)</p>
              </div>
            </div>
            <button
              onClick={() => deleteCustomCategory(cat.id)}
              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
              title="Delete category"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

