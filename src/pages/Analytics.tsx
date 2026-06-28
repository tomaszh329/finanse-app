import { useEffect, useState } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell,
} from 'recharts';
import { TrendingUp, TrendingDown, Download } from 'lucide-react';
import { api } from '../lib/api';

export default function Analytics() {
    const [overview, setOverview] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const ovRes = await api.analytics.overview();
                setOverview(ovRes);
            } catch (err) { console.error(err); }
            finally { setLoading(false); }
        };
        loadData();
    }, []);

    const handleExportCSV = async () => {
        try {
            const blob = await api.export.csv();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'finora-transactions.csv';
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) { console.error(err); }
    };

    const handleExportExcel = async () => {
        try {
            const blob = await api.export.excel();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'finora-transactions.xls';
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) { console.error(err); }
    };

    if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full" /></div>;

    const cm = overview?.currentMonth || { expenses: 0, income: 0, balance: 0 };
    const changes = overview?.changes || { expenses: '0', income: '0' };
    const catData = overview?.categoryBreakdown || [];
    const monthlyTrend = overview?.monthlyTrend || [];
    const forecast = overview?.forecast || { projectedExpenses: 0, remaining: 0, daysLeft: 0 };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-semibold tracking-tighter">Analityka</h1>
                    <p className="text-zinc-400 mt-1">Szczegółowe raporty i prognozy</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={handleExportCSV} className="px-5 py-3 border border-white/20 rounded-2xl text-sm hover:bg-white/5 transition-all flex items-center gap-x-2">
                        <Download className="w-4 h-4" /> CSV
                    </button>
                    <button onClick={handleExportExcel} className="px-5 py-3 border border-white/20 rounded-2xl text-sm hover:bg-white/5 transition-all flex items-center gap-x-2">
                        <Download className="w-4 h-4" /> Excel
                    </button>
                </div>
            </div>

            {/* Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="text-sm text-zinc-400 mb-1">Wydatki (bieżący miesiąc)</div>
                    <div className="text-3xl font-semibold text-rose-400">{cm.expenses.toFixed(2)} zł</div>
                    <div className={`flex items-center gap-1 text-xs mt-2 ${parseFloat(changes.expenses) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {parseFloat(changes.expenses) > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {changes.expenses}% vs poprzedni miesiąc
                    </div>
                </div>
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="text-sm text-zinc-400 mb-1">Przychody (bieżący miesiąc)</div>
                    <div className="text-3xl font-semibold text-emerald-400">{cm.income.toFixed(2)} zł</div>
                    <div className={`flex items-center gap-1 text-xs mt-2 ${parseFloat(changes.income) > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {parseFloat(changes.income) > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {changes.income}% vs poprzedni miesiąc
                    </div>
                </div>
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="text-sm text-zinc-400 mb-1">Prognoza wydatków</div>
                    <div className="text-3xl font-semibold text-amber-400">{forecast.projectedExpenses.toFixed(2)} zł</div>
                    <div className="text-xs text-zinc-500 mt-2">{forecast.daysLeft} dni do końca miesiąca</div>
                </div>
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <div className="text-sm text-zinc-400 mb-1">Subskrypcje</div>
                    <div className="text-3xl font-semibold text-violet-400">{overview?.subscriptionsMonthly?.toFixed(2) || '0.00'} zł</div>
                    <div className="text-xs text-zinc-500 mt-2">miesięcznie</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Trend */}
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Trend miesięczny (6 miesięcy)</h3>
                    {monthlyTrend.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={monthlyTrend}>
                                <CartesianGrid strokeDasharray="2 2" stroke="#27272a" />
                                <XAxis dataKey="month" stroke="#3f3f46" />
                                <YAxis stroke="#3f3f46" />
                                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px', color: '#a1a1aa' }} />
                                <Line type="natural" dataKey="expenses" stroke="#f43f5e" strokeWidth={3} dot={false} name="Wydatki" />
                                <Line type="natural" dataKey="income" stroke="#10b981" strokeWidth={3} dot={false} name="Przychody" />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="text-zinc-500 text-center py-12">Brak danych</div>
                    )}
                </div>

                {/* Category Breakdown Pie */}
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Wydatki według kategorii</h3>
                    {catData.length > 0 ? (
                        <>
                            <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                    <Pie data={catData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="total">
                                        {catData.map((entry: any, index: number) => (
                                            <Cell key={index} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="space-y-2 mt-4">
                                {catData.slice(0, 5).map((cat: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-x-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                                            <span className="text-zinc-400">{cat.icon} {cat.name}</span>
                                        </div>
                                        <div className="flex gap-x-4">
                                            <span className="text-zinc-500">{cat.count} tx</span>
                                            <span className="font-medium">{cat.total.toFixed(2)} zł</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="text-zinc-500 text-center py-12">Brak danych</div>
                    )}
                </div>
            </div>

            {/* Top Merchants */}
            {overview?.topMerchants?.length > 0 && (
                <div className="bg-zinc-900 rounded-3xl p-6 border border-white/5">
                    <h3 className="text-lg font-semibold mb-6">Najwięksi wydawcy</h3>
                    <div className="space-y-4">
                        {overview.topMerchants.map((m: any, i: number) => (
                            <div key={i} className="flex items-center justify-between">
                                <div className="flex items-center gap-x-3">
                                    <span className="text-zinc-500 w-6">{i + 1}.</span>
                                    <span className="font-medium">{m.merchant}</span>
                                    <span className="text-xs text-zinc-500">{m.count} transakcji</span>
                                </div>
                                <span className="text-rose-400 font-mono">{m.total.toFixed(2)} zł</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}