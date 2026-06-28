import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Calendar,
    Plus,
} from 'lucide-react';
import {
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,
} from 'recharts';
import { api } from '../lib/api';
import { useAuthStore } from '../lib/store';

export default function Dashboard() {
    const { user } = useAuthStore();
    const navigate = useNavigate();
    const [stats, setStats] = useState<any>(null);
    const [budgets, setBudgets] = useState<any[]>([]);
    const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
    const [upcomingSubscriptions, setUpcomingSubscriptions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [statsRes, budgetsRes, txRes, subRes] = await Promise.all([
                    api.transactions.stats('month'),
                    api.budgets.withProgress(),
                    api.transactions.list({ limit: '5' }),
                    api.subscriptions.upcoming(),
                ]);
                setStats(statsRes);
                setBudgets(budgetsRes.budgets);
                setRecentTransactions(txRes.transactions);
                setUpcomingSubscriptions(subRes.subscriptions);
            } catch (err) {
                console.error('Failed to load dashboard data', err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full" />
            </div>
        );
    }

    const totalExpenses = stats?.totalExpenses || 0;
    const totalIncome = stats?.totalIncome || 0;
    const balance = (stats?.balance) || 0;

    const categoryData = stats?.byCategory?.map((c: any) => ({
        name: c.name,
        value: c.total,
        color: c.color,
        icon: c.icon,
    })) || [];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-semibold tracking-tighter">
                        Panel główny
                    </h1>
                    <p className="text-zinc-400 mt-1">
                        Witaj, {user?.name} · {new Date().toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}
                    </p>
                </div>
                <button
                    onClick={() => navigate('/transactions')}
                    className="flex items-center gap-x-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl transition-all"
                >
                    <Plus className="w-5 h-5" />
                    Dodaj transakcję
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-zinc-400">Saldo</div>
                        <Wallet className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="text-3xl font-semibold">
                        {balance.toLocaleString('pl-PL', { minimumFractionDigits: 2 })} zł
                    </div>
                </div>

                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-zinc-400">Przychody</div>
                        <TrendingUp className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="text-3xl font-semibold text-emerald-400">
                        +{totalIncome.toLocaleString('pl-PL', { minimumFractionDigits: 2 })} zł
                    </div>
                </div>

                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-zinc-400">Wydatki</div>
                        <TrendingDown className="w-5 h-5 text-rose-400" />
                    </div>
                    <div className="text-3xl font-semibold text-rose-400">
                        -{totalExpenses.toLocaleString('pl-PL', { minimumFractionDigits: 2 })} zł
                    </div>
                </div>

                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-zinc-400">Nadchodzące</div>
                        <Calendar className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="text-3xl font-semibold text-amber-400">
                        {upcomingSubscriptions.length} płatności
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Category Pie Chart */}
                <div className="lg:col-span-1 bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Wydatki według kategorii</h3>
                    {categoryData.length > 0 ? (
                        <>
                            <ResponsiveContainer width="100%" height={220}>
                                <PieChart>
                                    <Pie
                                        data={categoryData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={55}
                                        outerRadius={90}
                                        paddingAngle={3}
                                        dataKey="value"
                                    >
                                        {categoryData.map((entry: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="space-y-3 mt-4">
                                {categoryData.slice(0, 5).map((cat: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-x-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                                            <span className="text-zinc-400">{cat.icon} {cat.name}</span>
                                        </div>
                                        <span className="font-medium">{cat.value.toLocaleString('pl-PL', { minimumFractionDigits: 2 })} zł</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="text-zinc-500 text-center py-12">Brak wydatków w tym miesiącu</div>
                    )}
                </div>

                {/* Recent Transactions */}
                <div className="lg:col-span-1 bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Ostatnie transakcje</h3>
                    {recentTransactions.length > 0 ? (
                        <div className="space-y-4">
                            {recentTransactions.map((tx: any) => (
                                <div key={tx.id} className="flex items-center justify-between py-2">
                                    <div className="flex items-center gap-x-3">
                                        <div
                                            className="w-10 h-10 rounded-2xl flex items-center justify-center text-lg"
                                            style={{ backgroundColor: `${tx.category_color}20` }}
                                        >
                                            {tx.category_icon || '💳'}
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium">{tx.merchant || tx.description || 'Transakcja'}</div>
                                            <div className="text-xs text-zinc-500">{tx.category_name || 'Bez kategorii'}</div>
                                        </div>
                                    </div>
                                    <div className={`text-sm font-mono font-medium ${tx.type === 'expense' ? 'text-rose-400' : 'text-emerald-400'}`}>
                                        {tx.type === 'expense' ? '-' : '+'}{tx.amount.toFixed(2)} zł
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-zinc-500 text-center py-12">Brak transakcji</div>
                    )}
                </div>

                {/* Upcoming Subscriptions */}
                <div className="lg:col-span-1 bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Nadchodzące płatności</h3>
                    {upcomingSubscriptions.length > 0 ? (
                        <div className="space-y-4">
                            {upcomingSubscriptions.map((sub: any) => (
                                <div key={sub.id} className="flex items-center justify-between py-2">
                                    <div className="flex items-center gap-x-3">
                                        <div className="w-10 h-10 bg-zinc-800 rounded-2xl flex items-center justify-center text-lg">
                                            📄
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium">{sub.name}</div>
                                            <div className="text-xs text-zinc-500">
                                                {new Date(sub.next_payment_date).toLocaleDateString('pl-PL')}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-sm font-mono font-medium text-amber-400">
                                        {sub.amount.toFixed(2)} zł
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-zinc-500 text-center py-12">Brak nadchodzących płatności</div>
                    )}
                </div>
            </div>

            {/* Budget Progress */}
            {budgets.length > 0 && (
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Budżety w tym miesiącu</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {budgets.slice(0, 6).map((budget: any) => (
                            <div key={budget.id} className="bg-zinc-950 rounded-2xl p-5 border border-white/5">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-x-2">
                                        <span>{budget.category_icon || '💰'}</span>
                                        <span className="font-medium text-sm">{budget.name}</span>
                                    </div>
                                    <span className={`text-xs font-medium ${budget.percentage > 85 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                        {budget.percentage}%
                                    </span>
                                </div>
                                <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${budget.percentage > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                                        style={{ width: `${budget.percentage}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-xs text-zinc-500 mt-2">
                                    <span>{budget.remaining.toFixed(2)} zł zostało</span>
                                    <span>{budget.amount.toFixed(2)} zł</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}