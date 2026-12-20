import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, History, KeyRound, Lock, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import generatorHeaderBgLight from '@/assets/generator-header-bg-light.png';
import generatorHeaderBgDark from '@/assets/generator-header-bg-dark.png';
import { generateReadablePassword, generateSecurePassword, type PasswordGeneratorOptions } from '@/utils/passwordGenerator';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { useVault } from '@/contexts/VaultContext';
import { CustomSwitch } from '@/components/common/CustomSwitch';

export const GeneratorPage: React.FC = () => {
  const { copyToClipboard } = useVault();
  const [options, setOptions] = useState<PasswordGeneratorOptions>({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: false,
  });
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const regenerate = useCallback(() => {
    const next = generateSecurePassword(options);
    setPassword(next);
    setCopied(false);
    setHistory((prev) => [next, ...prev.filter((p) => p !== next)].slice(0, 6));
  }, [options]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const strength = evaluatePasswordStrength(password);

  const handleCopy = async () => {
    await copyToClipboard(password, 'Generated password copied');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyReadable = () => {
    const next = generateReadablePassword();
    setPassword(next);
    setHistory((h) => [next, ...h].slice(0, 8));
  };

  return (
    <div className="space-y-5 pb-24 animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 rounded-none sm:rounded-2xl p-4 pb-8 sm:p-6 sm:pb-10">
        <div
          className="absolute inset-0 pointer-events-none bg-cover bg-right bg-[image:var(--gen-bg-light)] dark:bg-[image:var(--gen-bg-dark)]"
          style={{
            '--gen-bg-light': `url(${generatorHeaderBgLight})`,
            '--gen-bg-dark': `url(${generatorHeaderBgDark})`,
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 22%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 22%, black 100%)',
          } as React.CSSProperties}
        />
        <div className="relative z-10 max-w-[68%]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              Password Generator
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Generate strong, random passwords locally.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Main Generator Section (no outer parent card) */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3 h-full">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            <span>Generated Password</span>
          </div>
          {/* Output Box */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 flex items-center justify-between gap-2.5">
            <span className="font-mono text-sm sm:text-base break-all select-all">{password}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={regenerate}
                className="p-2 rounded-xl bg-white dark:bg-navy-900 hover:bg-slate-200 dark:hover:bg-navy-800 transition-colors"
                title="Regenerate"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-fuchsia-600 hover:from-pink-500 hover:to-fuchsia-500 text-white text-xs font-semibold shadow-sm"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Strength Bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Strength: <strong>{strength.label}</strong>
              </span>
              <span className="text-slate-400">{strength.entropyBits} bits of entropy</span>
            </div>
            <div className="h-2 w-full bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${strength.color}`}
                style={{ width: `${(strength.score + 1) * 20}%` }}
              />
            </div>
          </div>

          {/* Length Slider */}
          <div>
            <div className="flex justify-between items-center text-sm font-medium mb-2">
              <span>Password Length</span>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-pink-500/10 text-pink-600 dark:text-pink-400">{options.length}</span>
            </div>
            <input
              type="range"
              min={6}
              max={64}
              value={options.length}
              onChange={(e) => setOptions((o) => ({ ...o, length: Number(e.target.value) }))}
              style={{
                background: `linear-gradient(to right, #db2777 ${((options.length - 6) / (64 - 6)) * 100}%, rgba(148,163,184,0.25) ${((options.length - 6) / (64 - 6)) * 100}%)`,
              }}
              className="w-full cm-range"
            />
          </div>

          {/* Character Toggles */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'uppercase', label: 'Uppercase (A-Z)' },
              { key: 'lowercase', label: 'Lowercase (a-z)' },
              { key: 'numbers', label: 'Numbers (0-9)' },
              { key: 'symbols', label: 'Symbols (!@#$)' },
            ].map((item) => (
              <div
                key={item.key}
                className="bg-white dark:bg-navy-900 rounded-xl px-2.5 py-1 shadow-sm"
              >
                <CustomSwitch
                  label={item.label}
                  checked={options[item.key as keyof PasswordGeneratorOptions] as boolean}
                  onChange={(checked) => setOptions((o) => ({ ...o, [item.key]: checked }))}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={applyReadable}
              className="col-span-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-xl px-4 py-3 shadow-md shadow-purple-500/20 flex items-center justify-center text-xs font-bold transition-all active:scale-[0.99]"
            >
              Generate Readable Password
            </button>
          </div>
        </div>

        {/* Recent History Card */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-navy-900 flex flex-col gap-3 h-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-500" />
              <h2 className="text-sm font-bold">Recent (In-Memory Only)</h2>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-500"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center my-auto">
              No recent passwords in this session.
            </p>
          ) : (
            <div className="space-y-2 flex-1 overflow-y-auto">
              {history.map((item, idx) => (
                <div
                  key={`${idx}-${item}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850"
                >
                  <span className="font-mono text-xs truncate">{item}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(item, 'Password copied')}
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-navy-800 text-indigo-500 shrink-0"
                    title="Copy"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
