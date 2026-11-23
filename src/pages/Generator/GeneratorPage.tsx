import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, ShieldCheck } from 'lucide-react';
import { generateSecurePassword, type PasswordGeneratorOptions } from '@/utils/passwordGenerator';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { useVault } from '@/contexts/VaultContext';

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

  const regenerate = useCallback(() => {
    setPassword(generateSecurePassword(options));
    setCopied(false);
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

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Password Generator</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Cryptographically secure random generation using <code>crypto.getRandomValues</code>
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 space-y-6">
        {/* Output Box */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="font-mono text-base sm:text-lg break-all select-all">{password}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={regenerate}
              className="p-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-navy-800"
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
            min={8}
            max={64}
            value={options.length}
            onChange={(e) => setOptions((o) => ({ ...o, length: Number(e.target.value) }))}
            className="w-full accent-indigo-600"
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
            <label
              key={item.key}
              className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              <span className="text-sm font-medium">{item.label}</span>
              <input
                type="checkbox"
                checked={options[item.key as keyof PasswordGeneratorOptions] as boolean}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, [item.key]: e.target.checked }))
                }
                className="w-4 h-4 accent-indigo-600"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

