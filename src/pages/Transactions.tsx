import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { Transaction, Category } from '../types';

export default function Transactions() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<string>('');

    const [formData, setFormData] = useState({
        amount: '',
        description: '',
        merchant: '',
        type: 'expense' as 'expense' | 'income',
        date: new Date().toISOString().split('T')[0],
        category_id: '',
        payment_method: 'card',
        note: '',
    });

    const loadData = async () => {
        try {
            const params: Record<string, string> = {};
            if (search) params.search = search;
            if (filterType) params.type = filterType;
            const [txRes, catRes] = await Promise.all([
                api.transactions.list(params),
                api.categories.list(),
            ]);
            setTransactions(txRes.transactions);
            setCategories(catRes.categories);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, [search, filterType]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.transactions.create({
                ...formData,
                amount: parseFloat(formData.amount),
            });
            setShowAddModal(false);
            setFormData({
                amount: '',
                description: '',
                merchant: '',
                type: 'expense',
                date: new Date().toISOString().split('T')[0],
                category_id: '',
                payment_method: 'card',
                note: '',
            });
            loadData();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Usunąć tę transakcję?')) {
            await api.transactions.delete(id);
            loadData();
        }
    };

    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);

    if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full" /></div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-semibold tracking-tighter">Transakcje</h1>
                    <div className="flex gap-x-4 mt-2">
                        <span className="text-rose-400">Wydatki: {totalExpenses.toFixed(2)} zł</span>
                        <span className="text-emerald-400">Przychody: {totalIncome.toFixed(2)} zł</span>
                    </div>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-x-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl transition-all"
                >
                    <Plus className="w-5 h-5" /> Dodaj
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Szukaj transakcji..."
                        className="w-full bg-zinc-900 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50"
                    />
                </div>
                <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="bg-zinc-900 border border-white/10 rounded-2xl py-3 px-5 text-white focus:outline-none focus:border-emerald-500/50"
                >
                    <option value="">Wszystkie</option>
                    <option value="expense">Wydatki</option>
                    <option value="income">Przychody</option>
                </select>
            </div>

            {/* Transactions List */}
            <div className="bg-zinc-900 rounded-3xl border border-white/5 overflow-hidden">
                {transactions.length === 0 ? (
                    <div className="text-center py-16 text-zinc-500">Brak transakcji</div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {transactions.map((tx) => (
                            <div key={tx.id} className="flex items-center justify-between px-6 py-4 hover:bg-white/5 transition-colors">
                                <div className="flex items-center gap-x-4">
                                    <div
                                        className="w-10 h-10 rounded-2xl flex items-center justify-center text-lg"
                                        style={{ backgroundColor: `${tx.category_color || '#3f3f46'}20` }}
                                    >
                                        {tx.category_icon || '💳'}
                                    </div>
                                    <div>
                                        <div className="font-medium">{tx.merchant || tx.description || 'Transakcja'}</div>
                                        <div className="text-xs text-zinc-500">
                                            {tx.category_name || 'Bez kategorii'} · {new Date(tx.date).toLocaleDateString('pl-PL')}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-x-4">
                                    <div className={`font-mono font-medium ${tx.type === 'expense' ? 'text-rose-400' : 'text-emerald-400'}`}>
                                        {tx.type === 'expense' ? '-' : '+'}{tx.amount.toFixed(2)} zł
                                    </div>
                                    <button onClick={() => handleDelete(tx.id)} className="text-zinc-600 hover:text-rose-400 transition-colors">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
                    <div className="bg-zinc-900 border border-white/10 rounded-3xl p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-semibold mb-6">Dodaj transakcję</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setFormData({ ...formData, type: 'expense' })}
                                    className={`flex-1 py-3 rounded-2xl font-medium transition-all ${formData.type === 'expense' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' : 'bg-zinc-800 text-zinc-400'}`}>
                                    Wydatek
                                </button>
                                <button type="button" onClick={() => setFormData({ ...formData, type: 'income' })}
                                    className={`flex-1 py-3 rounded-2xl font-medium transition-all ${formData.type === 'income' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-400'}`}>
                                    Przychód
                                </button>
                            </div>

                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Kwota</label>
                                <input type="number" step="0.01" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-zinc-400 mb-1">Miejsce</label>
                                    <input type="text" value={formData.merchant} onChange={e => setFormData({ ...formData, merchant: e.target.value })}
                                        className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" />
                                </div>
                                <div>
                                    <label className="block text-sm text-zinc-400 mb-1">Kategoria</label>
                                    <select value={formData.category_id} onChange={e => setFormData({ ...formData, category_id: e.target.value })}
                                        className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50">
                                        <option value="">Wybierz</option>
                                        {categories.filter(c => c.type === formData.type).map(c => (
                                            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Data</label>
                                <input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>

                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Opis</label>
                                <input type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" />
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-3 border border-white/20 rounded-2xl text-zinc-300 hover:bg-white/5 transition-all">Anuluj</button>
                                <button type="submit"
                                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl transition-all">Dodaj</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}