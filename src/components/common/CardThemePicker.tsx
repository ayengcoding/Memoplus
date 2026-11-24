import React, { useState } from 'react';
import { Pipette, Shuffle } from 'lucide-react';
import { CARD_PATTERNS, type CardPatternStyle } from '@/types';
import { CardWavePattern } from './CardWavePattern';

const PRESET_GRADIENTS = [
  { label: 'Pink Rose', value: 'from-pink-600 via-rose-600 to-fuchsia-700' },
  { label: 'Indigo', value: 'from-indigo-600 via-indigo-700 to-violet-800' },
  { label: 'Emerald', value: 'from-emerald-600 via-teal-700 to-cyan-800' },
  { label: 'Blue', value: 'from-blue-600 via-sky-700 to-indigo-800' },
  { label: 'Slate', value: 'from-slate-700 via-slate-800 to-navy-900' },
  { label: 'Amber', value: 'from-amber-600 via-orange-700 to-rose-800' },
];

const COLOR_PALETTE = [
  '#ec4899',
  '#db2777',
  '#4f46e5',
  '#7c3aed',
  '#2563eb',
  '#0891b2',
  '#059669',
  '#d97706',
  '#e11d48',
  '#334155',
];

function parseCustomGradient(val?: string): string[] {
  if (!val || !val.startsWith('linear-gradient(')) {
    return ['#ec4899', '#8b5cf6', '#06b6d4'];
  }
  const matches = val.match(/#[0-9a-fA-F]{6}/g);
  if (matches && matches.length >= 2) return matches.slice(0, 3);
  return ['#ec4899', '#8b5cf6', '#06b6d4'];
}

function randomRichHex(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 68 + Math.floor(Math.random() * 22);
  const l = 38 + Math.floor(Math.random() * 16);
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

interface CardThemePickerProps {
  value: string;
  onChange: (value: string) => void;
  pattern?: CardPatternStyle;
  onPatternChange?: (pattern: CardPatternStyle) => void;
  allowDefault?: boolean;
}

export const CardThemePicker: React.FC<CardThemePickerProps> = ({
  value,
  onChange,
  pattern = 'waves',
  onPatternChange,
  allowDefault = false,
}) => {
  const [isCustom, setIsCustom] = useState(() => value.startsWith('linear-gradient('));
  const [customStops, setCustomStops] = useState<string[]>(() => {
    const parsed = parseCustomGradient(value);
    return [parsed[0] ?? '#ec4899', parsed[1] ?? '#8b5cf6', parsed[2] ?? '#06b6d4'];
  });
  const [stopCount, setStopCount] = useState<2 | 3>(() =>
    parseCustomGradient(value).length === 2 ? 2 : 3
  );
  const [activeStop, setActiveStop] = useState<0 | 1 | 2>(0);

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
        Card Background Theme
      </label>
      <div className="flex flex-wrap items-center gap-2.5">
        {allowDefault && (
          <button
            type="button"
            onClick={() => {
              setIsCustom(false);
              onChange('');
            }}
            className={`h-8 px-3 rounded-lg bg-slate-100 dark:bg-navy-850 text-[11px] font-semibold transition-transform ${!isCustom && !value
                ? 'scale-105 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                : 'opacity-75 hover:opacity-100'
              }`}
          >
            Default
          </button>
        )}
        {PRESET_GRADIENTS.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => {
              setIsCustom(false);
              onChange(c.value);
            }}
            className={`h-8 w-11 rounded-lg bg-gradient-to-br ${c.value} transition-transform ${!isCustom && value === c.value
                ? 'scale-105 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                : 'opacity-75 hover:opacity-100'
              }`}
            title={c.label}
          />
        ))}
        <button
          type="button"
          onClick={() => {
            setIsCustom(true);
            const activeStops = customStops.slice(0, stopCount);
            onChange(`linear-gradient(135deg, ${activeStops.join(', ')})`);
          }}
          style={{
            background: `linear-gradient(135deg, ${customStops.slice(0, stopCount).join(', ')})`,
          }}
          className={`h-8 px-3 rounded-lg text-[11px] font-bold text-white transition-transform ${isCustom
              ? 'scale-105 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
              : 'opacity-80 hover:opacity-100'
            }`}
        >
          Custom
        </button>
      </div>

      {isCustom && (
        <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Custom Gradient
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = [randomRichHex(), randomRichHex(), randomRichHex()];
                  setCustomStops(next);
                  onChange(`linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 hover:bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold transition-colors"
              >
                <Shuffle className="w-3 h-3" /> Random
              </button>
              <div className="inline-flex rounded-lg bg-white dark:bg-navy-900 p-0.5">
                {([2, 3] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      setStopCount(cnt);
                      if (activeStop >= cnt) setActiveStop(0);
                      onChange(`linear-gradient(135deg, ${customStops.slice(0, cnt).join(', ')})`);
                    }}
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${stopCount === cnt
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                  >
                    {cnt} Colors
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className="h-7 w-full rounded-lg"
            style={{
              background: `linear-gradient(135deg, ${customStops.slice(0, stopCount).join(', ')})`,
            }}
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex rounded-xl bg-white dark:bg-navy-900 p-1 gap-1">
              {Array.from({ length: stopCount }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveStop(idx as 0 | 1 | 2)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${activeStop === idx
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: customStops[idx] }}
                  />
                  Color {idx + 1}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 hover:bg-indigo-600/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors">
                <Pipette className="w-3 h-3 text-indigo-500" />
                <span>Pick</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(customStops[activeStop]) ? customStops[activeStop] : '#ec4899'}
                  onChange={(e) => {
                    const next = [...customStops];
                    next[activeStop] = e.target.value;
                    setCustomStops(next);
                    onChange(`linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`);
                  }}
                  className="sr-only"
                />
              </label>

              <input
                type="text"
                value={customStops[activeStop]}
                onChange={(e) => {
                  const val = e.target.value;
                  const next = [...customStops];
                  next[activeStop] = val;
                  setCustomStops(next);
                  if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                    onChange(`linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`);
                  }
                }}
                className="w-24 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 font-mono text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="#ec4899"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {COLOR_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  const next = [...customStops];
                  next[activeStop] = hex;
                  setCustomStops(next);
                  onChange(`linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`);
                }}
                style={{ backgroundColor: hex }}
                className={`w-7 h-7 rounded-full transition-transform ${customStops[activeStop].toLowerCase() === hex
                    ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-950'
                    : 'opacity-80 hover:opacity-100'
                  }`}
                title={hex}
              />
            ))}
          </div>
        </div>
      )}

      {onPatternChange && value && (
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Card Pattern Style
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
            {CARD_PATTERNS.map((pat) => (
              <button
                key={pat.id}
                type="button"
                onClick={() => onPatternChange(pat.id)}
                className={`relative overflow-hidden rounded-lg px-2 py-1.5 text-[10px] font-semibold text-white transition-transform ${
                  pattern === pat.id
                    ? 'scale-105 ring-2 ring-offset-1 ring-indigo-500 dark:ring-offset-navy-900'
                    : 'opacity-75 hover:opacity-100'
                } ${value.startsWith('linear-gradient(') ? '' : `bg-gradient-to-br ${value}`}`}
                style={value.startsWith('linear-gradient(') ? { background: value } : undefined}
              >
                <CardWavePattern pattern={pat.id} />
                <span className="relative z-10">{pat.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

