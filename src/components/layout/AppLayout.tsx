import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    ChevronRight,
    Download,
    Menu,
    Moon,
    PanelLeftClose,
    PanelLeftOpen,
    Search,
    Sun,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import dashboardIcon from '@/assets/dashboard-icon.png';
import vaultIcon from '@/assets/vault-icon.png';
import idsIcon from '@/assets/ids-icon.png';
import notesIcon from '@/assets/notes-icon.png';
import documentsIcon from '@/assets/documents-icon.png';
import generatorIcon from '@/assets/generator-icon.png';
import settingsIcon from '@/assets/settings-icon.png';
import scannerFabIcon from '@/assets/scanner-fab.png';
import scannerFabLightIcon from '@/assets/scanner-fab-light.png';
import sidebarBg from '@/assets/sidebar-bg.jpg';
import sidebarBgDark from '@/assets/sidebar-bg-dark.jpg';
import memoplusIcon from '@/assets/memoplus-icon.png';
import headerBg from '@/assets/header-bg.png';
import headerBgLight from '@/assets/header-bg-light.png';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useVault } from '@/contexts/VaultContext';
import { cn } from '@/utils/cn';
import { stripHtmlToText } from '@/utils/sanitize';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const makeImgIcon = (src: string): React.FC<{ className?: string }> => () => (
    <img src={src} alt="" className="w-7 h-7 object-contain shrink-0" />
);

const DashboardImgIcon = makeImgIcon(dashboardIcon);
const VaultImgIcon = makeImgIcon(vaultIcon);
const IdsImgIcon = makeImgIcon(idsIcon);
const NotesImgIcon = makeImgIcon(notesIcon);
const DocumentsImgIcon = makeImgIcon(documentsIcon);
const ScannerImgIcon = makeImgIcon(scannerFabIcon);
const GeneratorImgIcon = makeImgIcon(generatorIcon);
const SettingsImgIcon = makeImgIcon(settingsIcon);

const NAV_SECTIONS = [
    {
        title: 'Dashboard',
        items: [
            { to: '/dashboard', label: 'Home', icon: DashboardImgIcon, color: '' },
            { to: '/vault', label: 'Password Vault', icon: VaultImgIcon, color: '' },
            { to: '/ids', label: 'Digital IDs', icon: IdsImgIcon, color: '' },
            { to: '/notes', label: 'Private Notes', icon: NotesImgIcon, color: '' },
            { to: '/documents', label: 'Secured Docs', icon: DocumentsImgIcon, color: '' },
        ],
    },
    {
        title: 'Others',
        items: [
            { to: '/scanner', label: 'Cam Scanner', icon: ScannerImgIcon, color: '' },
            { to: '/generator', label: 'Pass Generator', icon: GeneratorImgIcon, color: '' },
            { to: '/settings', label: 'Settings', icon: SettingsImgIcon, color: '' },
        ],
    },
];

export const AppLayout: React.FC = () => {
    const { theme, toggleTheme } = useTheme();
    const { user, profile } = useAuth();
    const { clipboardStatus, credentials, notes } = useVault();
    const navigate = useNavigate();
    const location = useLocation();
    const isScanner = location.pathname === '/scanner';
    const hasPlusFab = ['/vault', '/ids', '/documents', '/notes'].includes(location.pathname);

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

    const avatarUrl = !avatarError
        ? user?.photoURL || profile?.photoURL || user?.providerData?.find((p) => p.photoURL)?.photoURL
        : undefined;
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


    const renderNavLinks = (onClick?: () => void, collapsed = false) => (
        <nav className="flex-1 px-0 py-4 space-y-4 overflow-y-auto">
            {NAV_SECTIONS.map((section) => (
                <div key={section.title} className="space-y-2">
                    {!collapsed && (
                        <div className="pl-4 pr-3 pt-2 pb-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-purple-600/70 dark:text-purple-300/70">
                            {section.title}
                        </div>
                    )}
                    {section.items.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={onClick}
                            title={collapsed ? item.label : undefined}
                            className={({ isActive }) =>
                                cn(
                                    'flex items-center text-sm font-medium transition-all',
                                    collapsed ? 'w-10 h-10 mx-auto rounded-xl justify-center p-0' : 'gap-2.5 pl-4 pr-3 py-1.5',
                                    isActive
                                        ? 'bg-gradient-to-r from-purple-500/20 via-purple-500/10 to-transparent text-purple-900 dark:from-purple-500/25 dark:via-purple-500/10 dark:to-transparent dark:text-purple-200 font-semibold'
                                        : 'text-slate-700 dark:text-slate-300 hover:bg-purple-500/5'
                                )
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <item.icon className={cn('w-5 h-5 shrink-0', !isActive && item.color)} />
                                    {!collapsed && (
                                        <>
                                            <span className="flex-1 truncate">{item.label}</span>
                                            <ChevronRight className="w-4 h-4 shrink-0 opacity-40" />
                                        </>
                                    )}
                                </>
                            )}
                        </NavLink>
                    ))}
                </div>
            ))}
        </nav>
    );

    return (
        <div className="min-h-screen flex bg-slate-100 dark:bg-navy-950 bg-[radial-gradient(ellipse_at_top_left,_rgba(168,85,247,0.08),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.08),_transparent_50%)] dark:bg-[radial-gradient(ellipse_at_top_left,_rgba(168,85,247,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.12),_transparent_55%)] text-slate-900 dark:text-slate-100 overflow-x-clip">
            {/* Desktop Sidebar */}
            <aside
                style={{ backgroundImage: `url(${theme === 'dark' ? sidebarBgDark : sidebarBg})` }}
                className={cn(
                    'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-navy-900 bg-cover bg-center z-20 transition-all duration-200',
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
            </aside>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex p-3">
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside
                        style={{ backgroundImage: `url(${theme === 'dark' ? sidebarBgDark : sidebarBg})` }}
                        className="relative w-64 max-w-[80vw] bg-white dark:bg-navy-900 bg-cover bg-center rounded-3xl overflow-hidden flex flex-col h-full pt-8 z-10 animate-slide-up"
                    >
                        <div className="px-5 pt-2 pb-4 border-b border-purple-200/50 dark:border-white/10 flex items-center gap-3">
                            <img src={memoplusIcon} alt="Memo+" className="w-11 h-11 rounded-xl object-contain shrink-0" />
                            <div>
                                <div className="text-xl font-bold leading-tight text-purple-950 dark:text-white">
                                    Memo+
                                </div>
                                <div className="text-[11px] font-medium text-purple-600/80 dark:text-purple-300/80">
                                    Your Secure Digital Vault
                                </div>
                            </div>
                        </div>
                        {renderNavLinks(() => setMobileOpen(false))}
                        <div className="px-4 py-3 text-center text-[11px] font-medium text-purple-600/70 dark:text-purple-300/60">
                            Memo+ v1.0.0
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
                {!isScanner && (
                <header
                    className="fixed top-8 left-3 right-3 lg:left-[252px] z-30 rounded-2xl overflow-hidden bg-white/80 dark:bg-navy-900/90 backdrop-blur-md bg-no-repeat px-4 sm:px-6 py-3 flex items-center justify-between gap-3 transition-all duration-200"
                    style={{
                        backgroundImage: `url(${theme === 'dark' ? headerBg : headerBgLight})`,
                        backgroundSize: '100% 100%',
                        backgroundPosition: 'bottom center',
                    }}
                >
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
                            <div className="hidden lg:block min-w-0 flex-1">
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
                )}

                {/* Page Body */}
                <main className={`flex-1 p-4 sm:p-6 lg:p-8 w-full ${isScanner ? 'pt-10 sm:pt-10 lg:pt-10' : 'pt-28 sm:pt-28 lg:pt-28'}`}>
                    <Outlet />
                </main>
            </div>

            {/* Mobile Bottom Nav */}
            {!isScanner && (
            <nav
                className="lg:hidden fixed inset-x-3 h-16 rounded-2xl bg-white/80 dark:bg-navy-900/80 backdrop-blur-md bg-gradient-to-r from-purple-500/10 via-white/60 to-indigo-500/10 dark:from-purple-900/30 dark:via-navy-900/70 dark:to-indigo-900/30 z-20 grid grid-cols-5 items-center px-1"
                style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
                {[
                    { to: '/dashboard', label: 'Home', icon: DashboardImgIcon },
                    { to: '/vault', label: 'Vault', icon: VaultImgIcon },
                    { to: '/ids', label: 'IDs', icon: IdsImgIcon },
                    { to: '/documents', label: 'Docs', icon: DocumentsImgIcon },
                    { to: '/notes', label: 'Notes', icon: NotesImgIcon },
                ].map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className="relative flex flex-col items-center justify-end h-full pb-2 outline-none focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]"
                    >
                        {({ isActive }) => (
                            <>
                                <span
                                    className={cn(
                                        'flex items-center justify-center rounded-full transition-all duration-300',
                                        isActive
                                            ? 'absolute -top-4 w-11 h-11 bg-white dark:bg-navy-900 bg-gradient-to-r from-purple-50 via-white to-indigo-50 dark:from-navy-850 dark:via-navy-900 dark:to-indigo-950 ring-[6px] ring-slate-100 dark:ring-navy-950'
                                            : 'w-7 h-7 text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    <item.icon className="w-5 h-5" />
                                </span>
                                <span
                                    className={cn(
                                        'mt-1.5 text-[10px] leading-none transition-all duration-200',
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
            )}

            {/* Floating Smart Scanner button: animates above Plus FAB on Vault/IDs/Docs/Notes */}
            {!isScanner && (
            <button
                type="button"
                onClick={() => navigate('/scanner')}
                aria-label="Open Smart Scanner"
                title="Smart Scanner"
                className={`fixed right-5 bottom-28 lg:bottom-8 z-30 w-11 h-11 bg-transparent flex items-center justify-center active:scale-95 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                    hasPlusFab ? '-translate-y-[52px]' : 'translate-y-0'
                }`}
            >
                <img src={scannerFabLightIcon} alt="Smart Scanner" className="w-11 h-11 object-contain block dark:hidden" />
                <img src={scannerFabIcon} alt="Smart Scanner" className="w-11 h-11 object-contain hidden dark:block" />
            </button>
            )}

            {/* Clipboard Toast */}
            {clipboardStatus && (
                <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium animate-slide-up">
                    {clipboardStatus}
                </div>
            )}
        </div>
    );
};

