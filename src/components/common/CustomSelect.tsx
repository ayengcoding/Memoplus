import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption<T extends string | number = string> {
 value: T;
 label: string;
}

interface CustomSelectProps<T extends string | number = string> {
 value: T;
 onChange: (value: T) => void;
 options: SelectOption<T>[];
 className?: string;
  buttonClassName?: string;
 size?: 'sm' | 'md';
 placeholder?: string;
 align?: 'left' | 'right';
}

export function CustomSelect<T extends string | number = string>({
 value,
 onChange,
 options,
 className,
  buttonClassName,
 size = 'md',
 placeholder = 'Select...',
 align = 'left',
}: CustomSelectProps<T>) {
 const [open, setOpen] = useState(false);
 const containerRef = useRef<HTMLDivElement | null>(null);

 const selected = options.find((o) => o.value === value);

 useEffect(() => {
 const handleOutside = (e: MouseEvent) => {
 if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
 setOpen(false);
 }
 };
 const handleKeyDown = (e: KeyboardEvent) => {
 if (e.key === 'Escape') setOpen(false);
 };
 document.addEventListener('mousedown', handleOutside);
 document.addEventListener('keydown', handleKeyDown);
 return () => {
 document.removeEventListener('mousedown', handleOutside);
 document.removeEventListener('keydown', handleKeyDown);
 };
 }, []);

 return (
 <div ref={containerRef} className={cn('relative', className)}>
 <button
 type="button"
 onClick={() => setOpen((o) => !o)}
 aria-haspopup="listbox"
 aria-expanded={open}
 className={cn(
 'w-full flex items-center justify-between gap-2.5 rounded-xl bg-slate-200/70 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-slate-800 dark:text-slate-100 font-medium transition-all outline-none',
 'focus:ring-2 focus:ring-indigo-500/40',
 open && ' ring-2 ring-indigo-500/30',
 size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2.5 text-sm',
          buttonClassName
 )}
 >
 <span className="text-left leading-snug">{selected ? selected.label : placeholder}</span>
 <ChevronDown
 className={cn(
 'w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200',
 open && 'rotate-180 text-indigo-500'
 )}
 />
 </button>

 {open && (
 <div
 role="listbox"
 className={cn(
 'absolute z-40 mt-1.5 min-w-full w-max max-w-[360px] max-h-64 overflow-y-auto rounded-xl bg-slate-100 dark:bg-navy-800 p-1.5 animate-fade-in',
 align === 'right' ? 'right-0' : 'left-0'
 )}
 >
 {options.map((opt) => {
 const isSelected = opt.value === value;
 return (
 <button
 key={String(opt.value)}
 type="button"
 role="option"
 aria-selected={isSelected}
 onClick={() => {
 onChange(opt.value);
 setOpen(false);
 }}
 className={cn(
 'w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors',
 size === 'sm' ? 'text-xs' : 'text-sm',
 isSelected
 ? 'bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 font-semibold'
 : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800'
 )}
 >
 <span className="truncate">{opt.label}</span>
 {isSelected && <Check className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
 </button>
 );
 })}
 </div>
 )}
 </div>
 );
}
