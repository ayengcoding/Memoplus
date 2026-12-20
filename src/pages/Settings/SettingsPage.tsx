import React, { useEffect, useState } from 'react';
import { Database, Fingerprint, LogOut, Mail, Moon, Save, Sun, Trash2, User } from 'lucide-react';
import {
 authenticateBiometric,
 clearBiometricSecret,
 isBiometricAvailable,
 isBiometricEnabled,
 saveBiometricSecret,
} from '@/services/biometric';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { changeAccountPassword, linkEmailPasswordToCurrentUser, logoutUser, updateUserDisplayName } from '@/firebase/auth';
import { saveUserProfile } from '@/firebase/firestore';
import { clearUserLocalCache } from '@/services/indexedDb';
import { CustomSelect } from '@/components/common/CustomSelect';
import { SecurityPage } from '@/pages/Security/SecurityPage';
import { TrashPage } from '@/pages/Trash/TrashPage';
import { CategoriesPage } from '@/pages/Categories/CategoriesPage';

export const SettingsPage: React.FC = () => {
 const { user, profile, updateProfileState, updateSettings } = useAuth();
 const { theme, setTheme } = useTheme();

 const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
 const [autoLockMinutes, setAutoLockMinutes] = useState(profile?.settings.autoLockMinutes ?? 5);
 const [clipboardSeconds, setClipboardSeconds] = useState(
 profile?.settings.clipboardClearSeconds ?? 30
 );

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [linkPass, setLinkPass] = useState('');
 const [statusMsg, setStatusMsg] = useState<string | null>(null);
 const [errorMsg, setErrorMsg] = useState<string | null>(null);

 const [bioAvailable, setBioAvailable] = useState(false);
 const [bioEnabled, setBioEnabled] = useState(false);
 const [bioFeedback, setBioFeedback] = useState<string | null>(null);
 const [activeTab, setActiveTab] = useState<'general' | 'security' | 'trash' | 'categories'>('general');

 useEffect(() => {
 isBiometricAvailable().then((avail) => {
 setBioAvailable(avail);
 if (avail && user) {
 setBioEnabled(isBiometricEnabled(user.uid));
 }
 });
 }, [user]);

 const isPasswordUser = user?.providerData.some((p) => p.providerId === 'password');
 const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'support' | 'licenses' | null>(null);

 const handleSaveProfile = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!user || !profile) return;
 setStatusMsg(null);
 setErrorMsg(null);
 try {
 await updateUserDisplayName(user, displayName);
 const updated = {
 ...profile,
 displayName: displayName.trim(),
 updatedAt: Date.now(),
 };
 await saveUserProfile(updated);
 updateProfileState(updated);
 await updateSettings({
 autoLockMinutes,
 clipboardClearSeconds: clipboardSeconds,
 theme,
 });
 setStatusMsg('Profile and vault preferences saved.');
 } catch (err) {
 setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
 }
 };

 const handleAccountPasswordChange = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!user) return;
 setStatusMsg(null);
 setErrorMsg(null);
 try {
 await changeAccountPassword(user, currPass, newPass);
 setCurrPass('');
 setNewPass('');
 setStatusMsg('Firebase account password updated.');
 } catch (err) {
 setErrorMsg(err instanceof Error ? err.message : 'Failed to update account password.');
 }
 };

 const handleClearCache = async () => {
 if (!user) return;
 await clearUserLocalCache(user.uid);
 setStatusMsg('Local encrypted IndexedDB cache cleared.');
 };

 return (
 <div className="space-y-6 pb-24 animate-fade-in">
 <div className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 rounded-none sm:rounded-2xl p-4 pb-8 sm:p-6 sm:pb-10 bg-gradient-to-r from-purple-500/15 via-violet-500/10 to-indigo-500/15 dark:from-purple-900/40 dark:via-violet-900/30 dark:to-indigo-900/40 backdrop-blur-md">
 <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
   App{' '}
   <span className="bg-gradient-to-r from-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
     Settings
   </span>
 </h1>
 <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
 Manage your profile, security center, timers, theme, and offline storage
 </p>
 </div>

 <div className="flex items-center gap-2 overflow-x-auto pb-1">
 <button
 type="button"
 onClick={() => setActiveTab('general')}
 className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
 activeTab === 'general'
 ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
 : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
 }`}
 >
 General
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('security')}
 className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
 activeTab === 'security'
 ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
 : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
 }`}
 >
 Security Center
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('trash')}
 className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
 activeTab === 'trash'
 ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
 : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
 }`}
 >
 Trash
 </button>
 <button
 type="button"
 onClick={() => setActiveTab('categories')}
 className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
 activeTab === 'categories'
 ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
 : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
 }`}
 >
 Categories
 </button>
 </div>

 {activeTab === 'security' ? (
 <SecurityPage />
 ) : activeTab === 'trash' ? (
 <TrashPage />
 ) : activeTab === 'categories' ? (
 <CategoriesPage />
 ) : (
 <>

 {statusMsg && (
 <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs">
 {statusMsg}
 </div>
 )}
 {errorMsg && (
 <div className="p-3.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
 {errorMsg}
 </div>
 )}

 {/* Profile & Vault Preferences */}
 <form
 onSubmit={handleSaveProfile}
 className="p-6 rounded-2xl bg-white/95 dark:bg-navy-900/95 backdrop-blur-md space-y-5 shadow-sm"
 >
 <div className="flex items-center gap-3">
 <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-500 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
 <User className="w-4 h-4" />
 </div>
 <h2 className="text-base font-bold">Profile & Vault Preferences</h2>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Display Name
 </label>
 <div className="relative">
 <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
 <input
 type="text"
 value={displayName}
 onChange={(e) => setDisplayName(e.target.value)}
 className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-purple-500"
 />
 </div>
 </div>
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Email Address
 </label>
 <div className="relative">
 <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
 <input
 type="text"
 disabled
 value={user?.email ?? ''}
 className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-950/50 text-sm text-slate-500"
 />
 </div>
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Auto-Lock Vault After Inactivity
 </label>
 <CustomSelect
 value={autoLockMinutes}
 onChange={(v) => setAutoLockMinutes(Number(v))}
              buttonClassName="bg-slate-100 dark:bg-navy-850"
 options={[
 { value: 1, label: '1 minute' },
 { value: 5, label: '5 minutes' },
 { value: 15, label: '15 minutes' },
 { value: 30, label: '30 minutes' },
 { value: 0, label: 'Never (Manual lock only)' },
 ]}
 />
 </div>

  <div>
  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
  Clipboard Auto-Clear
  </label>
  <CustomSelect
  value={clipboardSeconds}
  onChange={(v) => setClipboardSeconds(Number(v))}
               buttonClassName="bg-slate-100 dark:bg-navy-850"
  options={[
 { value: 15, label: '15 seconds' },
 { value: 30, label: '30 seconds' },
 { value: 60, label: '60 seconds' },
 { value: 0, label: 'Disabled' },
 ]}
 />
 </div>
 </div>

 {bioAvailable && user && (
 <div className="pt-2 border-t border-slate-200 dark:border-navy-800 space-y-3">
 <div className="flex items-center justify-between gap-3">
 <div className="flex items-center gap-2.5">
 <Fingerprint className="w-4 h-4 text-indigo-500 shrink-0" />
 <div>
 <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
 Fingerprint Unlock
 </p>
 <p className="text-[11px] text-slate-500 dark:text-slate-400">
 Unlock your vault with your device fingerprint
 </p>
 </div>
 </div>
 <button
 type="button"
 onClick={async () => {
 setErrorMsg(null);
 setStatusMsg(null);
 setBioFeedback(null);
 if (bioEnabled) {
 clearBiometricSecret(user.uid);
 localStorage.removeItem('memo_bio_uid');
 setBioEnabled(false);
 setBioFeedback('Fingerprint unlock disabled.');
 } else {
 const ok = await authenticateBiometric('Enable Fingerprint Unlock');
 if (ok) {
 saveBiometricSecret(user.uid, user.uid);
 localStorage.setItem('memo_bio_uid', user.uid);
 setBioEnabled(true);
 setBioFeedback('Fingerprint unlock enabled!');
 } else {
 setBioFeedback('Fingerprint verification cancelled.');
 }
 }
 }}
 className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
 bioEnabled
 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
 : 'bg-indigo-600 text-white hover:bg-indigo-500'
 }`}
 >
 {bioEnabled ? 'Disable' : 'Enable'}
 </button>
 </div>

 {bioFeedback && (
 <p className="text-xs font-medium text-emerald-500">{bioFeedback}</p>
 )}
 </div>
 )}

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
 Appearance
 </label>
 <div className="flex gap-3">
 <button
 type="button"
 onClick={() => setTheme('light')}
 className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
 theme === 'light'
 ? ' bg-indigo-500/10 text-indigo-600'
 : ' '
 }`}
 >
 <Sun className="w-4 h-4" /> Light Mode
 </button>
 <button
 type="button"
 onClick={() => setTheme('dark')}
 className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
 theme === 'dark'
 ? ' bg-indigo-500/10 text-indigo-400'
 : ' '
 }`}
 >
 <Moon className="w-4 h-4" /> Dark Mode
 </button>
 </div>
 </div>

 <button
 type="submit"
 className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
 >
 <Save className="w-4 h-4" /> Save Preferences
 </button>
 </form>

 {/* Firebase Account Password */}
 {isPasswordUser ? (
 <form
 onSubmit={handleAccountPasswordChange}
 className="p-6 rounded-2xl bg-white dark:bg-navy-900 space-y-4"
 >
 <h2 className="text-base font-bold">Change Account Login Password</h2>
 <p className="text-xs text-slate-500">
 Updates your Firebase authentication password (requires re-authentication).
 </p>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <input
 type="password"
 required
 value={currPass}
 onChange={(e) => setCurrPass(e.target.value)}
 placeholder="Current Account Password"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none"
 />
 <input
 type="password"
 required
 value={newPass}
 onChange={(e) => setNewPass(e.target.value)}
 placeholder="New Account Password (min 8 chars)"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none"
 />
 </div>
 <button
 type="submit"
 className="px-5 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-semibold"
 >
 Update Account Password
 </button>
 </form>
 ) : user?.email ? (
 <form
 onSubmit={async (e) => {
 e.preventDefault();
 setErrorMsg(null);
 setStatusMsg(null);
 try {
 await linkEmailPasswordToCurrentUser(linkPass);
 setLinkPass('');
 setStatusMsg('Account password linked! You can now sign in with Email/Password or use Forgot Password.');
 } catch (err) {
 setErrorMsg(err instanceof Error ? err.message : 'Failed to link password.');
 }
 }}
 className="p-6 rounded-2xl bg-white dark:bg-navy-900 space-y-4"
 >
 <h2 className="text-base font-bold">Set Account Login Password</h2>
 <p className="text-xs text-slate-500">
 You signed in with Google. Set a password to also enable Email/Password login and Forgot Password recovery.
 </p>
 <input
 type="password"
 required
 minLength={8}
 value={linkPass}
 onChange={(e) => setLinkPass(e.target.value)}
 placeholder="Create Account Password (min 8 chars)"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none"
 />
 <button
 type="submit"
 className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-xs font-semibold"
 >
 Set Account Password
 </button>
 </form>
 ) : null}

 {/* Offline Cache Management */}
 <div className="p-6 rounded-2xl bg-white/95 dark:bg-navy-900/95 backdrop-blur-md flex items-center justify-between gap-4 shadow-sm">
 <div className="flex items-center gap-3.5">
 <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
 <Database className="w-5 h-5" />
 </div>
 <div>
 <h2 className="text-base font-bold">Offline Encrypted Cache</h2>
 <p className="text-xs text-slate-500 mt-0.5">
 Clear locally cached encrypted records from IndexedDB on this device.
 </p>
 </div>
 </div>
 <button
 type="button"
 onClick={handleClearCache}
 className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold shrink-0 transition-colors"
 >
 <Trash2 className="w-3.5 h-3.5" /> Clear Cache
 </button>
 </div>

      {/* Legal & Support */}
      <div className="p-6 rounded-2xl bg-white/95 dark:bg-navy-900/95 backdrop-blur-md space-y-3 shadow-sm">
        <h2 className="text-base font-bold">Legal &amp; Support</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            { id: 'privacy' as const, label: 'Privacy Policy', desc: 'How Memo+ protects your encrypted data' },
            { id: 'terms' as const, label: 'Terms of Use', desc: 'Usage terms and responsibilities' },
            { id: 'support' as const, label: 'Help & Support', desc: 'Get help or contact support' },
            { id: 'licenses' as const, label: 'Open-Source Licenses', desc: 'Third-party libraries used in Memo+' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLegalModal(item.id)}
              className="text-left p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 hover:bg-purple-50 dark:hover:bg-purple-500/10 transition-colors"
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Log Out */}
 <div className="p-6 rounded-2xl bg-white/95 dark:bg-navy-900/95 backdrop-blur-md flex items-center justify-between gap-4 shadow-sm">
 <div className="flex items-center gap-3.5">
 <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
 <LogOut className="w-5 h-5" />
 </div>
 <div>
 <h2 className="text-base font-bold">Account Session</h2>
 <p className="text-xs text-slate-500 mt-0.5">
 Sign out of your Memo+ account on this device.
 </p>
 </div>
 </div>
 <button
 type="button"
 onClick={() => logoutUser()}
 className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0 transition-colors shadow-sm"
 >
 <LogOut className="w-3.5 h-3.5" /> Log Out
 </button>
 </div>
 </>
 )}

 {legalModal && (
   <div
     className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
     onClick={() => setLegalModal(null)}
   >
     <div
       className="w-full max-w-md rounded-2xl bg-white dark:bg-navy-900 p-6 space-y-4 shadow-2xl border border-slate-200/70 dark:border-white/10 max-h-[80vh] overflow-y-auto"
       onClick={(e) => e.stopPropagation()}
     >
       <div className="flex items-center justify-between">
         <h3 className="text-base font-bold text-slate-900 dark:text-white">
           {legalModal === 'privacy' && 'Privacy Policy'}
           {legalModal === 'terms' && 'Terms of Use'}
           {legalModal === 'support' && 'Help & Support'}
           {legalModal === 'licenses' && 'Open-Source Licenses'}
         </h3>
         <button
           type="button"
           onClick={() => setLegalModal(null)}
           className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300"
         >
           Close
         </button>
       </div>
       <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5 leading-relaxed">
         {legalModal === 'privacy' && (
           <>
             <p>Memo+ encrypts your vault credentials, digital IDs, documents, and private notes using your Master Password before they are stored.</p>
             <p>Your Master Password is never transmitted or stored in plaintext. Camera and gallery access for Smart Scanner are processed locally on your device.</p>
           </>
         )}
         {legalModal === 'terms' && (
           <>
             <p>By using Memo+, you are responsible for maintaining the confidentiality of your Master Password and account credentials.</p>
             <p>Because Memo+ uses zero-knowledge client-side encryption, lost Master Passwords cannot be recovered.</p>
           </>
         )}
         {legalModal === 'support' && (
           <>
             <p>Need help with Memo+?</p>
             <p>Visit <span className="font-semibold text-purple-600 dark:text-purple-400">https://memoplus.ayengcoding.com/</span> or reach out via GitHub at <span className="font-semibold text-purple-600 dark:text-purple-400">github.com/ayengcoding/Memoplus</span>.</p>
           </>
         )}
         {legalModal === 'licenses' && (
           <>
             <p>Memo+ is built with open-source software including:</p>
             <ul className="list-disc pl-4 space-y-1">
               <li>React &amp; React Router (MIT)</li>
               <li>Capacitor &amp; Capacitor Plugins (MIT)</li>
               <li>Tailwind CSS &amp; Lucide Icons (MIT / ISC)</li>
               <li>Firebase JS SDK (Apache-2.0)</li>
               <li>jsPDF &amp; PDF.js (MIT / Apache-2.0)</li>
             </ul>
           </>
         )}
       </div>
     </div>
   </div>
 )}
 </div>
 );
};

