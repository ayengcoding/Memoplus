import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
    CreditCard,
    Download,
    FileKey2,
    FileText,
    FolderKanban,
    KeyRound,
    LayoutDashboard,
    Lock,
    LogOut,
    Menu,
    Moon,
    PanelLeftClose,
    PanelLeftOpen,
    Search,
    Settings,
    ShieldAlert,
    Star,
    Sun,
    Trash2,
    Wand2,
    X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useVault } from '@/contexts/VaultContext';
import { logoutUser } from '@/firebase/auth';
import { cn } from '@/utils/cn';
import { stripHtmlToText } from '@/utils/sanitize';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/vault', label: 'Password Vault', icon: KeyRound },
    { to: '/ids', label: 'Digital IDs', icon: CreditCard },
    { to: '/notes', label: 'Private Notes', icon: FileText },
    { to: '/documents', label: 'Secure Documents', icon: FileKey2 },
    { to: '/favorites', label: 'Favorites', icon: Star },
    { to: '/categories', label: 'Categories', icon: FolderKanban },
    { to: '/generator', label: 'Password Generator', icon: Wand2 },
    { to: '/security', label: 'Security Center', icon: ShieldAlert },
    { to: '/trash', label: 'Trash', icon: Trash2 },
    { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppLayout: React.FC = () => {
    const { theme, toggleTheme } = useTheme();
    const { user, profile } = useAuth();
    const { lockVault, clipboardStatus, credentials, notes } = useVault();
    const navigate = useNavigate();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [headerSearch, setHeaderSearch] = useState('');

    const headerSearchResults = useMemo(() => {
        const q = headerSearch.trim().toLowerCase();
        if (!q) return null;
        return {
            creds: credentials
                .filter(
                    (c) =>
                        !c.deletedAt &&
                        (c.title.toLowerCase().includes(q) ||
                            c.username.toLowerCase().includes(q) ||
                            c.url.toLowerCase().includes(q))
                )
                .slice(0, 5),
            notes: notes
                .filter(
                    (n) =>
                        !n.deletedAt &&
                        !n.archived &&
                        (n.title.toLowerCase().includes(q) ||
                            stripHtmlToText(n.content).toLowerCase().includes(q))
                )
                .slice(0, 5),
        };
    }, [headerSearch, credentials, notes]);

    const avatarUrl = !avatarError ? user?.photoURL || profile?.photoURL : undefined;
    const displayName = profile?.displayName ?? user?.displayName ?? 'User';
    const initialLetter = (displayName || user?.email || 'U')[0].toUpperCase();

    useEffect(() => {
        const handler = (e: Event) => {
            e.preventDefault();
            setInstallPrompt(e as BeforeInstallPromptEvent);
        };
        window.addEventListener('beforeinstallprompt', handler);
        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    const handleInstall = async () => {
        if (!installPrompt) return;
        await installPrompt.prompt();
        const { outcome } = await installPrompt.userChoice;
        if (outcome === 'accepted') {
            setInstallPrompt(null);
        }
    };

    const handleSignOut = async () => {
        lockVault();
        await logoutUser();
        navigate('/login');
    };

    const renderNavLinks = (onClick?: () => void, collapsed = false) => (
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => (
                <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClick}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                        cn(
                            'flex items-center rounded-xl text-sm font-medium transition-all',
                            collapsed ? 'w-10 h-10 mx-auto justify-center p-0' : 'gap-3 px-3.5 py-2.5',
                            isActive
                                ? 'bg-indigo-600 text-white '
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800/80 hover:text-slate-900 dark:hover:text-slate-100'
                        )
                    }
                >
                    <item.icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                </NavLink>
            ))}
        </nav>
    );

    return (
        <div className="min-h-screen flex bg-slate-100 dark:bg-navy-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">
            {/* Desktop Sidebar */}
            <aside
                className={cn(
                    'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-navy-900 z-20 transition-all duration-200',
                    sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
                )}
            >
                <div
                    className={cn(
                        'h-16 flex items-center relative',
                        sidebarCollapsed ? 'justify-center px-3' : 'justify-between px-4'
                    )}
                >
                    {sidebarCollapsed ? (
                        <BrandLogo iconOnly size="sm" />
                    ) : (
                        <BrandLogo size="sm" />
                    )}
                    <button
                        type="button"
                        onClick={() => setSidebarCollapsed((c) => !c)}
                        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        className={cn(
                            'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors',
                            sidebarCollapsed
                                ? 'absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white dark:bg-navy-800 flex items-center justify-center z-30'
                                : 'p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800'
                        )}
                    >
                        {sidebarCollapsed ? (
                            <PanelLeftOpen className="w-3.5 h-3.5" />
                        ) : (
                            <PanelLeftClose className="w-4 h-4" />
                        )}
                    </button>
                </div>
                {renderNavLinks(undefined, sidebarCollapsed)}
                <div className="p-3">
                    <div className={sidebarCollapsed ? 'flex flex-col items-center gap-2' : 'grid grid-cols-2 gap-2'}>
                        <button
                            onClick={handleSignOut}
                            title="Sign Out"
                            className={cn(
                                'inline-flex items-center justify-center rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors',
                                sidebarCollapsed ? 'w-10 h-10 p-0' : 'gap-1.5 px-3 py-2'
                            )}
                        >
                            <LogOut className="w-4 h-4 shrink-0" />
                            {!sidebarCollapsed && <span>Sign Out</span>}
                        </button>
                        <button
                            onClick={lockVault}
                            title="Lock Vault"
                            className={cn(
                                'inline-flex items-center justify-center rounded-xl bg-slate-900 dark:bg-navy-800 text-white hover:opacity-90 text-xs font-semibold transition-opacity',
                                sidebarCollapsed ? 'w-10 h-10 p-0' : 'gap-1.5 px-3 py-2'
                            )}
                        >
                            <Lock className="w-4 h-4 shrink-0" />
                            {!sidebarCollapsed && <span>Lock</span>}
                        </button>
                    </div>
                </div>
            </aside>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex p-3">
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-navy-900 rounded-3xl overflow-hidden flex flex-col h-full z-10 animate-slide-up">
                        <div className="h-16 px-5 flex items-center justify-between ">
                            <BrandLogo size="sm" />
                            <button
                                onClick={() => setMobileOpen(false)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        {renderNavLinks(() => setMobileOpen(false))}
                        <div className="p-4">
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={handleSignOut}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
                                >
                                    <LogOut className="w-3.5 h-3.5" />
                                    <span>Sign Out</span>
                                </button>
                                <button
                                    onClick={() => {
                                        setMobileOpen(false);
                                        lockVault();
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-navy-800 text-white hover:opacity-90 text-xs font-semibold transition-opacity"
                                >
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Lock</span>
                                </button>
                            </div>
                        </div>
                    </aside>
                </div>
            )}

            {/* Main Content */}
            <div
                className={cn(
                    'flex-1 min-w-0 flex flex-col min-h-screen pb-24 lg:pb-0 transition-all duration-200',
                    sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
                )}
            >
                {/* Top Bar */}
                <header className="sticky top-0 z-10 h-16 bg-white/80 dark:bg-navy-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-900 shrink-0"
                            aria-label="Open menu"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <div className="lg:hidden flex items-center gap-2 min-w-0 max-w-[210px]">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={displayName}
                                    referrerPolicy="no-referrer"
                                    onError={() => setAvatarError(true)}
                                    className="w-7 h-7 rounded-full object-cover shrink-0 ring-2 ring-indigo-500/30"
                                />
                            ) : (
                                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                    {initialLetter}
                                </div>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate leading-tight">{displayName}</p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                                    {user?.email}
                                </p>
                            </div>
                        </div>

                        <div className="hidden lg:block relative w-80">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={headerSearch}
                                onChange={(e) => setHeaderSearch(e.target.value)}
                                placeholder="Search passwords & notes..."
                                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            {headerSearchResults && (
                                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-navy-900 rounded-xl p-2 z-30 max-h-80 overflow-y-auto">
                                    {headerSearchResults.creds.length === 0 && headerSearchResults.notes.length === 0 ? (
                                        <p className="text-xs text-slate-500 p-3 text-center">No matches found</p>
                                    ) : (
                                        <>
                                            {headerSearchResults.creds.map((c) => (
                                                <button
                                                    key={c.id}
                                                    onClick={() => {
                                                        setHeaderSearch('');
                                                        navigate('/vault');
                                                    }}
                                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center justify-between"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold truncate">{c.title}</p>
                                                        <p className="text-[11px] text-slate-500 truncate">{c.username}</p>
                                                    </div>
                                                    <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500 shrink-0">
                                                        Vault
                                                    </span>
                                                </button>
                                            ))}
                                            {headerSearchResults.notes.map((n) => (
                                                <button
                                                    key={n.id}
                                                    onClick={() => {
                                                        setHeaderSearch('');
                                                        navigate('/notes');
                                                    }}
                                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center justify-between"
                                                >
                                                    <p className="text-xs font-semibold truncate">{n.title || 'Untitled Note'}</p>
                                                    <span className="text-[10px] px-2 py-0.5 rounded bg-violet-500/10 text-violet-500 shrink-0">
                                                        Note
                                                    </span>
                                                </button>
                                            ))}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        {installPrompt && (
                            <button
                                onClick={handleInstall}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/20 text-xs font-semibold transition-colors shrink-0"
                            >
                                <Download className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Install App</span>
                            </button>
                        )}

                        <div className="hidden lg:flex lg:order-2 items-center gap-2 min-w-0 max-w-[260px]">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={displayName}
                                    referrerPolicy="no-referrer"
                                    onError={() => setAvatarError(true)}
                                    className="w-7 h-7 rounded-full object-cover shrink-0 ring-2 ring-indigo-500/30"
                                />
                            ) : (
                                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                    {initialLetter}
                                </div>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate leading-tight">{displayName}</p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                                    {user?.email}
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={toggleTheme}
                            aria-label="Toggle theme"
                            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                            className="lg:order-1 lg:mr-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-xs font-semibold transition-colors shrink-0"
                        >
                            {theme === 'dark' ? (
                                <>
                                    <Sun className="w-4 h-4" />
                                    <span>
                                        Light<span className="hidden lg:inline"> Mode</span>
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Moon className="w-4 h-4" />
                                    <span>
                                        Dark<span className="hidden lg:inline"> Mode</span>
                                    </span>
                                </>
                            )}
                        </button>
                    </div>
                </header>

                {/* Page Body */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full">
                    <Outlet />
                </main>
            </div>

            {/* Mobile Bottom Nav */}
            <nav className="lg:hidden fixed bottom-3 inset-x-3 h-16 rounded-2xl bg-white dark:bg-navy-900 z-20 grid grid-cols-5 items-center px-1">
                {[
                    { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
                    { to: '/vault', label: 'Vault', icon: KeyRound },
                    { to: '/ids', label: 'IDs', icon: CreditCard },
                    { to: '/notes', label: 'Notes', icon: FileText },
                    { to: '/security', label: 'Security', icon: ShieldAlert },
                ].map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className="relative flex flex-col items-center justify-end h-full pb-2"
                    >
                        {({ isActive }) => (
                            <>
                                <span
                                    className={cn(
                                        'flex items-center justify-center rounded-full transition-all duration-300',
                                        isActive
                                            ? 'absolute -top-4 w-11 h-11 bg-indigo-600 text-white ring-[6px] ring-slate-100 dark:ring-navy-950'
                                            : 'w-7 h-7 text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    <item.icon className="w-5 h-5" />
                                </span>
                                <span
                                    className={cn(
                                        'mt-0.5 text-[10px] leading-none transition-all duration-200',
                                        isActive
                                            ? 'font-bold text-slate-900 dark:text-white'
                                            : 'font-medium text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {item.label}
                                </span>
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Clipboard Toast */}
            {clipboardStatus && (
                <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium animate-slide-up">
                    {clipboardStatus}
                </div>
            )}
        </div>
    );
};

