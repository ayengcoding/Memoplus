import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, History, RefreshCw, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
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

  const applyPreset = (preset: 'pin' | 'standard' | 'strong' | 'max') => {
    const nextOpts: Record<typeof preset, PasswordGeneratorOptions> = {
      pin: { length: 6, uppercase: false, lowercase: false, numbers: true, symbols: false, excludeAmbiguous: false },
      standard: { length: 14, uppercase: true, lowercase: true, numbers: true, symbols: false, excludeAmbiguous: true },
      strong: { length: 20, uppercase: true, lowercase: true, numbers: true, symbols: true, excludeAmbiguous: false },
      max: { length: 32, uppercase: true, lowercase: true, numbers: true, symbols: true, excludeAmbiguous: false },
    };
    setOptions(nextOpts[preset]);
  };

  const estimateCrackTime = (bits: number) => {
    if (bits < 35) return 'Seconds to minutes';
    if (bits < 55) return 'Hours to days';
    if (bits < 75) return 'Years';
    if (bits < 100) return 'Centuries';
    return 'Millions of years+';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Password Generator</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Cryptographically secure random generation using <code>crypto.getRandomValues</code>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Main Generator Card */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-navy-900 flex flex-col justify-between gap-5 h-full">
          {/* Output Box */}
          <div className="p-4 rounded-xl bg-slate-100 dark:bg-navy-850 flex items-center justify-between gap-3">
            <span className="font-mono text-base sm:text-lg break-all select-all">{password}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={regenerate}
                className="p-2.5 rounded-xl bg-white dark:bg-navy-900 hover:bg-slate-200 dark:hover:bg-navy-800 transition-colors"
                title="Regenerate"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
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
            <div className="flex justify-between text-sm font-medium mb-2">
              <span>Password Length</span>
              <span className="font-mono text-indigo-500">{options.length}</span>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'uppercase', label: 'Uppercase (A-Z)' },
              { key: 'lowercase', label: 'Lowercase (a-z)' },
              { key: 'numbers', label: 'Numbers (0-9)' },
              { key: 'symbols', label: 'Special Symbols (!@#$...)' },
              { key: 'excludeAmbiguous', label: 'Exclude Ambiguous (0, O, l, 1)' },
            ].map((item) => (
              <CustomSwitch
                key={item.key}
                label={item.label}
                checked={options[item.key as keyof PasswordGeneratorOptions] as boolean}
                onChange={(checked) => setOptions((o) => ({ ...o, [item.key]: checked }))}
              />
            ))}
          </div>
        </div>

        {/* Quick Presets Card */}
        <div className="lg:col-span-3 p-6 rounded-2xl bg-white dark:bg-navy-900 flex flex-col justify-between gap-4 h-full">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <h2 className="text-sm font-bold">Quick Presets</h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
              {[
                { id: 'pin', label: '6-Digit PIN', desc: 'Numbers only' },
                { id: 'standard', label: '14-Char Clean', desc: 'No symbols' },
                { id: 'strong', label: '20-Char Strong', desc: 'Recommended' },
                { id: 'max', label: '32-Char Max', desc: 'Ultra secure' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id as 'pin' | 'standard' | 'strong' | 'max')}
                  className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-indigo-600/10 text-left transition-colors"
                >
                  <p className="text-xs font-bold">{p.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{p.desc}</p>
                </button>
              ))}
              <button
                type="button"
                onClick={applyReadable}
                className="col-span-2 lg:col-span-1 p-3 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 text-left transition-colors"
              >
                <p className="text-xs font-bold">Readable (M!cr0w@v3)</p>
                <p className="text-[11px] opacity-80 mt-0.5">Memorable leetspeak</p>
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 flex flex-col gap-1 text-xs">
            <span className="text-slate-500 text-[11px]">Estimated Brute-Force Resistance</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {estimateCrackTime(strength.entropyBits)}
            </span>
          </div>
        </div>

        {/* Recent History Card */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-white dark:bg-navy-900 flex flex-col gap-3 h-full">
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
