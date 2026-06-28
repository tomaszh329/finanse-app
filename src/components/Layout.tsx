import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    ArrowLeftRight,
    PiggyBank,
    Repeat,
    Target,
    BarChart3,
    LogOut,
    User,
    Banknote,
} from 'lucide-react';
import { useAuthStore } from '../lib/store';

const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Panel' },
    { to: '/transactions', icon: ArrowLeftRight, label: 'Transakcje' },
    { to: '/budgets', icon: PiggyBank, label: 'Budżety' },
    { to: '/subscriptions', icon: Repeat, label: 'Subskrypcje' },
    { to: '/goals', icon: Target, label: 'Cele' },
    { to: '/analytics', icon: BarChart3, label: 'Analityka' },
];

export default function Layout() {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="flex h-screen bg-zinc-950 text-white">
            {/* Sidebar */}
            <aside className="w-64 bg-zinc-900 border-r border-white/10 flex flex-col flex-shrink-0">
                <div className="p-6 border-b border-white/10">
                    <div className="flex items-center gap-x-3">
                        <div className="w-8 h-8 bg-emerald-500 rounded-xl flex items-center justify-center">
                            <Banknote className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-semibold tracking-tighter text-2xl">finora</span>
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) =>
                                `flex items-center gap-x-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${isActive
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                                }`
                            }
                        >
                            <item.icon className="w-5 h-5" />
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="p-4 border-t border-white/10">
                    <div className="flex items-center gap-x-3 px-4 py-3">
                        <div className="w-8 h-8 bg-zinc-700 rounded-xl flex items-center justify-center">
                            <User className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{user?.name}</div>
                            <div className="text-xs text-zinc-500 truncate">{user?.email}</div>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-x-3 w-full px-4 py-3 rounded-2xl text-sm text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                    >
                        <LogOut className="w-5 h-5" />
                        Wyloguj się
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto bg-zinc-950">
                <div className="max-w-7xl mx-auto p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}