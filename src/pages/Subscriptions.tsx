import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { Subscription } from '../types';

export default function Subscriptions() {
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', amount: '', billing_cycle: 'monthly', next_payment_date: '', category: 'Subskrypcje', notes: '' });

    const loadData = async () => {
        try {
            const res = await api.subscriptions.list();
            setSubscriptions(res.subscriptions);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.subscriptions.create({ ...formData, amount: parseFloat(formData.amount) });
            setShowAddModal(false);
            setFormData({ name: '', amount: '', billing_cycle: 'monthly', next_payment_date: '', category: 'Subskrypcje', notes: '' });
            loadData();
        } catch (err) { console.error(err); }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Usunąć tę subskrypcję?')) {
            await api.subscriptions.delete(id);
            loadData();
        }
    };

    const handleToggle = async (sub: Subscription) => {
        await api.subscriptions.update(sub.id, { active: sub.active ? 0 : 1 });
        loadData();
    };

    const totalMonthly = subscriptions.filter(s => s.active).reduce((sum, s) => {
        if (s.billing_cycle === 'monthly') return sum + s.amount;
        if (s.billing_cycle === 'quarterly') return sum + s.amount / 3;
        if (s.billing_cycle === 'yearly') return sum + s.amount / 12;
        return sum + s.amount;
    }, 0);

    if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full" /></div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-semibold tracking-tighter">Subskrypcje</h1>
                    <p className="text-zinc-400 mt-1">Miesięcznie: <span className="text-amber-400 font-semibold">{totalMonthly.toFixed(2)} zł</span></p>
                </div>
                <button onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-x-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl transition-all">
                    <Plus className="w-5 h-5" /> Dodaj subskrypcję
                </button>
            </div>

            {subscriptions.length === 0 ? (
                <div className="bg-zinc-900 rounded-3xl border border-white/5 p-16 text-center text-zinc-500">
                    Nie masz żadnych subskrypcji.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {subscriptions.map((sub) => (
                        <div key={sub.id} className={`bg-zinc-900 rounded-3xl p-6 border transition-all ${sub.active ? 'border-white/5 hover:border-emerald-500/30' : 'border-zinc-800 opacity-60'}`}>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-x-3">
                                    <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center text-2xl">
                                        📄
                                    </div>
                                    <div>
                                        <div className="font-semibold">{sub.name}</div>
                                        <div className="text-xs text-zinc-500">{sub.category} · {sub.billing_cycle}</div>
                                    </div>
                                </div>
                                <button onClick={() => handleDelete(sub.id)} className="text-zinc-600 hover:text-rose-400">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex items-end justify-between mt-6">
                                <div>
                                    <div className="text-2xl font-semibold text-amber-400">{sub.amount.toFixed(2)} zł</div>
                                    <div className="text-xs text-zinc-500">
                                        Następna: {new Date(sub.next_payment_date).toLocaleDateString('pl-PL')}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggle(sub)}
                                    className={`px-4 py-2 rounded-2xl text-xs font-medium transition-all ${sub.active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-500'}`}
                                >
                                    {sub.active ? 'Aktywna' : 'Pauza'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
                    <div className="bg-zinc-900 border border-white/10 rounded-3xl p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-semibold mb-6">Dodaj subskrypcję</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Nazwa</label>
                                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-zinc-400 mb-1">Kwota</label>
                                    <input type="number" step="0.01" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                        className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                                </div>
                                <div>
                                    <label className="block text-sm text-zinc-400 mb-1">Cykl</label>
                                    <select value={formData.billing_cycle} onChange={e => setFormData({ ...formData, billing_cycle: e.target.value })}
                                        className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50">
                                        <option value="monthly">Miesięcznie</option>
                                        <option value="quarterly">Kwartalnie</option>
                                        <option value="yearly">Rocznie</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Następna płatność</label>
                                <input type="date" value={formData.next_payment_date} onChange={e => setFormData({ ...formData, next_payment_date: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-3 border border-white/20 rounded-2xl text-zinc-300 hover:bg-white/5">Anuluj</button>
                                <button type="submit"
                                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl">Dodaj</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}