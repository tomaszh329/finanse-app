import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { Category } from '../types';

export default function Budgets() {
    const [budgets, setBudgets] = useState<any[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', amount: '', category_id: '', period: 'monthly', start_date: '', end_date: '' });

    const loadData = async () => {
        try {
            const [bRes, cRes] = await Promise.all([api.budgets.withProgress(), api.categories.list()]);
            setBudgets(bRes.budgets);
            setCategories(cRes.categories);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.budgets.create({ ...formData, amount: parseFloat(formData.amount) });
            setShowAddModal(false);
            setFormData({ name: '', amount: '', category_id: '', period: 'monthly', start_date: '', end_date: '' });
            loadData();
        } catch (err) { console.error(err); }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Usunąć ten budżet?')) {
            await api.budgets.delete(id);
            loadData();
        }
    };

    if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full" /></div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-semibold tracking-tighter">Budżety</h1>
                    <p className="text-zinc-400 mt-1">Ustal miesięczne limity i kontroluj wydatki</p>
                </div>
                <button onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-x-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl transition-all">
                    <Plus className="w-5 h-5" /> Nowy budżet
                </button>
            </div>

            {budgets.length === 0 ? (
                <div className="bg-zinc-900 rounded-3xl border border-white/5 p-16 text-center text-zinc-500">
                    Nie masz jeszcze żadnych budżetów. Kliknij "Nowy budżet", aby rozpocząć.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {budgets.map((budget) => (
                        <div key={budget.id} className="bg-zinc-900 rounded-3xl p-6 border border-white/5 hover:border-emerald-500/30 transition-all">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-x-3">
                                    <span className="text-2xl">{budget.category_icon || '💰'}</span>
                                    <div>
                                        <div className="font-semibold">{budget.name}</div>
                                        <div className="text-xs text-zinc-500">{budget.category_name || 'Ogólny'}</div>
                                    </div>
                                </div>
                                <button onClick={() => handleDelete(budget.id)} className="text-zinc-600 hover:text-rose-400">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="mb-2 flex justify-between text-sm">
                                <span className="text-zinc-400">{budget.percentage}% wykorzystano</span>
                                <span className={budget.percentage > 85 ? 'text-rose-400' : 'text-emerald-400'}>
                                    {budget.spent.toFixed(2)} / {budget.amount.toFixed(2)} zł
                                </span>
                            </div>

                            <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-700 ${budget.percentage > 85 ? 'bg-rose-500' : budget.percentage > 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                    style={{ width: `${budget.percentage}%` }}
                                />
                            </div>

                            <div className="mt-4 text-sm text-zinc-500">
                                {budget.remaining > 0 ? (
                                    <span className="text-emerald-400">{budget.remaining.toFixed(2)} zł</span>
                                ) : (
                                    <span className="text-rose-400">Przekroczono limit!</span>
                                )}
                                <span> pozostało do {new Date(budget.end_date).toLocaleDateString('pl-PL')}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
                    <div className="bg-zinc-900 border border-white/10 rounded-3xl p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-semibold mb-6">Nowy budżet</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Nazwa</label>
                                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Kwota</label>
                                <input type="number" step="0.01" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Kategoria (opcjonalnie)</label>
                                <select value={formData.category_id} onChange={e => setFormData({ ...formData, category_id: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50">
                                    <option value="">Ogólny</option>
                                    {categories.filter(c => c.type === 'expense').map(c => (
                                        <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-zinc-400 mb-1">Od</label>
                                    <input type="date" value={formData.start_date} onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                                        className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                                </div>
                                <div>
                                    <label className="block text-sm text-zinc-400 mb-1">Do</label>
                                    <input type="date" value={formData.end_date} onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                                        className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-3 border border-white/20 rounded-2xl text-zinc-300 hover:bg-white/5">Anuluj</button>
                                <button type="submit"
                                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl">Utwórz</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}