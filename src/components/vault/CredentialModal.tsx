import React, { useState } from 'react';
import { DatePickerModal } from '@/components/common/DatePickerModal';
import { resolveSocialIcon, SOCIAL_ICON_CATEGORIES, SOCIAL_ICONS, suggestCategory } from '@/utils/socialIcons';
import { ChevronDown, Globe, Hash, Lock, Search, Tag, User } from 'lucide-react';
import { ArrowLeft, Eye, EyeOff, Wand2, X } from 'lucide-react';
import { DEFAULT_CATEGORIES, type CredentialData, type VaultCredential } from '@/types';
import { useVault } from '@/contexts/VaultContext';
import { generateSecurePassword } from '@/utils/passwordGenerator';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { CustomSelect } from '@/components/common/CustomSelect';


interface CredentialModalProps {
 initial?: VaultCredential | null;
 onClose: () => void;
 onSave: (data: CredentialData, existingId?: string) => Promise<void>;
}

export const CredentialModal: React.FC<CredentialModalProps> = ({
 initial,
 onClose,
 onSave,
}) => {
 const { categories } = useVault();
 const allCategories = [
 ...DEFAULT_CATEGORIES,
 ...categories.map((c) => c.name).filter((n) => !DEFAULT_CATEGORIES.includes(n as never)),
 ];

 const [title, setTitle] = useState(initial?.title ?? '');
 const [url, setUrl] = useState(initial?.url ?? '');
 const [username, setUsername] = useState(initial?.username ?? '');
 const [password, setPassword] = useState(initial?.password ?? '');
 const [category, setCategory] = useState(initial?.category ?? 'Other');
 const [notes, setNotes] = useState(initial?.notes ?? '');
 const [tagsInput, setTagsInput] = useState(initial?.tags.join(', ') ?? '');
 const [expiresAt, setExpiresAt] = useState(
 initial?.expiresAt ? new Date(initial.expiresAt).toISOString().split('T')[0] : ''
 );
 const [showPassword, setShowPassword] = useState(false);

  const [socialIcon, setSocialIcon] = useState(initial?.socialIcon ?? '');
  const [iconModalOpen, setIconModalOpen] = useState(false);
  const [iconSearch, setIconSearch] = useState('');
  const [iconCat, setIconCat] = useState<string>('All');
  const [categoryTouched, setCategoryTouched] = useState(Boolean(initial));
 const [saving, setSaving] = useState(false);

 const strength = evaluatePasswordStrength(password);

 const handleGenerate = () => {
 const generated = generateSecurePassword({
 length: 20,
 uppercase: true,
 lowercase: true,
 numbers: true,
 symbols: true,
 excludeAmbiguous: false,
 });
 setPassword(generated);
 setShowPassword(true);
 };

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setSaving(true);
 try {
 const tags = tagsInput
 .split(',')
 .map((t) => t.trim())
 .filter(Boolean);
 await onSave(
 {
 title: title.trim(),
 url: url.trim(),
 username: username.trim(),
 password,
 category,
 notes,
 tags,
 expiresAt: expiresAt ? new Date(expiresAt).getTime() : null,
      socialIcon: socialIcon || undefined,
 },
 initial?.id
 );
 onClose();
 } finally {
 setSaving(false);
 }
 };

 return (
 <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
 <div className="w-full max-w-2xl bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl overflow-hidden animate-slide-up h-full max-h-screen sm:h-auto sm:max-h-[90vh] flex flex-col">
 <div className="px-6 py-4 pt-14 sm:pt-4 flex items-center justify-between">
 <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-xs font-semibold shrink-0">
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <h2 className="text-base font-bold">
 {initial ? 'Edit Credential' : 'Add New Credential'}
 </h2>
 </div>
          <button
 onClick={onClose}
 className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
 >
 <X className="w-4 h-4" />
 </button>
 </div>

 <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
 <div className="flex-1 overflow-y-auto p-6 space-y-4">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Title *
 </label>
 <div className="relative">
 <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
 <input
 type="text"
 required
 value={title}
 onChange={(e) => {
   const val = e.target.value;
   setTitle(val);
   if (!categoryTouched) {
     const suggested = suggestCategory(val, allCategories);
     if (suggested) setCategory(suggested);
   }
 }}
 placeholder="e.g. GitHub"
 className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>
 </div>
 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Category
 </label>
 <div className="relative">
 <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
 <CustomSelect
 value={category}
 onChange={(val) => {
   setCategoryTouched(true);
   setCategory(val);
 }}
 options={allCategories.map((c) => ({ value: c, label: c }))}
 className="[&>button]:h-[42px] [&>button]:pl-9"
 />
 </div>
 </div>
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 App / Social Icon
 </label>
 <button
   type="button"
   onClick={() => {
     setIconSearch('');
     setIconCat('All');
     setIconModalOpen(true);
   }}
   className="w-full h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm flex items-center justify-between gap-2 outline-none focus:ring-2 focus:ring-indigo-500"
 >
   <span className="flex items-center gap-2 min-w-0">
     {(() => {
       const preview = resolveSocialIcon(socialIcon, title, url);
       return preview ? (
         <img
           src={preview}
           alt=""
           className="w-4 h-4 rounded object-cover bg-white/90 shrink-0"
         />
       ) : null;
     })()}
     <span className="truncate text-slate-700 dark:text-slate-200 text-xs font-medium">
       {socialIcon
         ? SOCIAL_ICONS.find((i) => i.id === socialIcon)?.label ?? 'Custom'
         : 'Auto'}
     </span>
   </span>
   <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
 </button>
 </div>
 </div>
 </div>

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Website URL
 </label>
 <div className="relative">
 <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
 <input
 type="text"
 value={url}
 onChange={(e) => setUrl(e.target.value)}
 placeholder="https://github.com"
 className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>
 </div>

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Username or Email
 </label>
 <div className="relative">
 <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
 <input
 type="text"
 value={username}
 onChange={(e) => setUsername(e.target.value)}
 placeholder="Optional (e.g. alex@example.com)"
 className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>
 </div>

 <div>
 <div className="flex items-center justify-between mb-1">
 <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
 Password *
 </label>
 <button
 type="button"
 onClick={handleGenerate}
 className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
 >
 <Wand2 className="w-3 h-3" /> Generate Strong
 </button>
 </div>
 <div className="relative">
 <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
 <input
 type={showPassword ? 'text' : 'password'}
 required
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-100 dark:bg-navy-850 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 <button
 type="button"
 onClick={() => setShowPassword((s) => !s)}
 className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
 >
 {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
 </button>
 </div>
 {password && (
 <div className="mt-1.5 flex items-center gap-2">
 <div className="flex-1 h-1.5 bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
 <div
 className={`h-full ${strength.color}`}
 style={{ width: `${(strength.score + 1) * 20}%` }}
 />
 </div>
 <span className="text-[11px] text-slate-500">{strength.label}</span>
 </div>
 )}
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Tags (comma-separated)
 </label>
 <div className="relative">
 <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
 <input
 type="text"
 value={tagsInput}
 onChange={(e) => setTagsInput(e.target.value)}
 placeholder="work, 2fa, ssh"
 className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>
 </div>
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Expiration Reminder
 </label>
 <DatePickerModal
 value={expiresAt}
 onChange={setExpiresAt}
 label="Expiration Reminder"
 />
 </div>
 </div>





 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Optional Notes
 </label>
 <textarea
 rows={3}
 value={notes}
 onChange={(e) => setNotes(e.target.value)}
 placeholder="Recovery codes, security questions, or PIN..."
 className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>

 </div>
 <div className="shrink-0 mx-4 mb-4 rounded-2xl shadow-lg bg-white/95 dark:bg-navy-850/95 backdrop-blur-md flex justify-end gap-3 px-4 py-3">
 <button
 type="button"
 onClick={onClose}
 className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-navy-700"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={saving}
 className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
 >
 {saving ? 'Encrypting...' : initial ? 'Save Changes' : 'Encrypt & Save'}
 </button>
 </div>
 </form>
 </div>

 {iconModalOpen && (
   <div
     className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
     onClick={() => setIconModalOpen(false)}
   >
     <div
       className="w-full max-w-md max-h-[82vh] rounded-3xl bg-white dark:bg-navy-900 border border-purple-500/15 dark:border-purple-400/20 shadow-2xl flex flex-col overflow-hidden animate-slide-up"
       onClick={(e) => e.stopPropagation()}
     >
       <div className="px-5 py-4 bg-gradient-to-r from-purple-500/15 via-violet-500/10 to-indigo-500/15 dark:from-purple-900/40 dark:via-violet-900/30 dark:to-indigo-900/40 flex items-center justify-between">
         <h3 className="text-sm font-bold text-slate-900 dark:text-white">
           Select App / Social Icon
         </h3>
         <button
           type="button"
           onClick={() => setIconModalOpen(false)}
           className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300"
         >
           <X className="w-4 h-4" />
         </button>
       </div>

       <div className="p-3 border-b border-slate-200/70 dark:border-slate-700/50 space-y-2.5">
         <div className="relative">
           <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
           <input
             type="text"
             value={iconSearch}
             onChange={(e) => setIconSearch(e.target.value)}
             placeholder="Search 200+ icons (e.g. Shopee, GCash, GitHub)..."
             className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-purple-500"
           />
         </div>
         <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
           {SOCIAL_ICON_CATEGORIES.map((cat) => (
             <button
               key={cat}
               type="button"
               onClick={() => setIconCat(cat)}
               className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                 iconCat === cat
                   ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-sm'
                   : 'bg-slate-100 dark:bg-navy-850 text-slate-600 dark:text-slate-300'
               }`}
             >
               {cat}
             </button>
           ))}
         </div>
       </div>

       <div className="p-3 overflow-y-auto grid grid-cols-4 gap-2.5">
         <button
           type="button"
           onClick={() => {
             setSocialIcon('');
             setIconModalOpen(false);
           }}
           className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl border transition-all ${
             socialIcon === ''
               ? 'border-purple-500 bg-purple-500/10 text-purple-600 dark:text-purple-300'
               : 'border-slate-200/70 dark:border-slate-700/50 bg-slate-50 dark:bg-navy-850 text-slate-600 dark:text-slate-300'
           }`}
         >
           <span className="w-12 h-12 rounded-xl bg-purple-500/15 flex items-center justify-center text-xs font-bold">
             Auto
           </span>
           <span className="text-[10px] font-medium truncate w-full text-center">Auto</span>
         </button>

         {SOCIAL_ICONS.filter(
           (item) =>
             (iconCat === 'All' || item.category === iconCat) &&
             item.label.toLowerCase().includes(iconSearch.trim().toLowerCase())
         ).map((item) => (
           <button
             key={item.id}
             type="button"
             onClick={() => {
               setSocialIcon(item.id);
               setIconModalOpen(false);
             }}
             className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl transition-all ${
               socialIcon === item.id
                 ? 'ring-2 ring-purple-500 bg-purple-500/10'
                 : 'hover:bg-slate-100 dark:hover:bg-navy-850'
             }`}
           >
             <img
               src={item.src}
               alt={item.label}
               className="w-12 h-12 rounded-xl object-cover bg-white/90 p-0.5 shadow-sm"
             />
             <span className="text-[10px] font-medium text-slate-700 dark:text-slate-200 truncate w-full text-center">
               {item.label}
             </span>
           </button>
         ))}
       </div>
     </div>
   </div>
 )}
 </div>
 );
};

