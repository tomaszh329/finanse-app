import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Target } from 'lucide-react';
import { api } from '../lib/api';
import type { SavingsGoal } from '../types';

export default function Goals() {
    const [goals, setGoals] = useState<SavingsGoal[]>([]);
    const [netWorth, setNetWorth] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', target_amount: '', deadline: '', icon: '🎯', color: '#10b981' });
    const [contributeData, setContributeData] = useState<{ id: string; amount: string } | null>(null);

    const loadData = async () => {
        try {
            const [gRes, nwRes] = await Promise.all([api.goals.list(), api.goals.netWorth()]);
            setGoals(gRes.goals);
            setNetWorth(nwRes);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.goals.create({ ...formData, target_amount: parseFloat(formData.target_amount) });
            setShowAddModal(false);
            setFormData({ name: '', target_amount: '', deadline: '', icon: '🎯', color: '#10b981' });
            loadData();
        } catch (err) { console.error(err); }
    };

    const handleContribute = async () => {
        if (!contributeData) return;
        try {
            await api.goals.contribute(contributeData.id, parseFloat(contributeData.amount));
            setContributeData(null);
            loadData();
        } catch (err) { console.error(err); }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Usunąć ten cel?')) {
            await api.goals.delete(id);
            loadData();
        }
    };

    if (loading) return <div className="flex items-center justify-center h-96"><div className="animate-spin w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full" /></div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-semibold tracking-tighter">Cele oszczędnościowe</h1>
                    <p className="text-zinc-400 mt-1">Oszczędzaj na to, co naprawdę ważne</p>
                </div>
                <button onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-x-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl transition-all">
                    <Plus className="w-5 h-5" /> Nowy cel
                </button>
            </div>

            {/* Net Worth Card */}
            {netWorth && (
                <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-3xl p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-sm text-zinc-400">Wartość netto</div>
                            <div className="text-4xl font-semibold text-emerald-400 mt-1">
                                {netWorth.netWorth.toLocaleString('pl-PL', { minimumFractionDigits: 2 })} zł
                            </div>
                        </div>
                        <Target className="w-12 h-12 text-emerald-400/50" />
                    </div>
                    <div className="flex gap-x-8 mt-4 text-sm">
                        <div><span className="text-zinc-500">Oszczędności: </span><span className="text-emerald-400">{netWorth.totalSavings.toFixed(2)} zł</span></div>
                        <div><span className="text-zinc-500">Saldo: </span><span className="text-white">{netWorth.balance.toFixed(2)} zł</span></div>
                    </div>
                </div>
            )}

            {goals.length === 0 ? (
                <div className="bg-zinc-900 rounded-3xl border border-white/5 p-16 text-center text-zinc-500">
                    Nie masz jeszcze żadnych celów. Stwórz pierwszy!
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {goals.map((goal) => {
                        const percentage = goal.target_amount > 0 ? Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100) : 0;
                        return (
                            <div key={goal.id} className={`bg-zinc-900 rounded-3xl p-6 border transition-all ${goal.completed ? 'border-emerald-500/30' : 'border-white/5 hover:border-emerald-500/30'}`}>
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-x-3">
                                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: `${goal.color}20` }}>
                                            {goal.icon}
                                        </div>
                                        <div>
                                            <div className="font-semibold">{goal.name}</div>
                                            <div className="text-xs text-zinc-500">
                                                {goal.deadline ? `Do ${new Date(goal.deadline).toLocaleDateString('pl-PL')}` : 'Bez terminu'}
                                            </div>
                                        </div>
                                    </div>
                                    <button onClick={() => handleDelete(goal.id)} className="text-zinc-600 hover:text-rose-400">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="mb-2 flex justify-between text-sm">
                                    <span className="text-zinc-400">{percentage}%</span>
                                    <span className="text-emerald-400">{goal.current_amount.toFixed(2)} / {goal.target_amount.toFixed(2)} zł</span>
                                </div>

                                <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-700"
                                        style={{ width: `${percentage}%`, backgroundColor: goal.color }}
                                    />
                                </div>

                                {goal.completed ? (
                                    <div className="mt-4 text-center text-emerald-400 font-semibold">✅ Osiągnięty!</div>
                                ) : (
                                    <div className="mt-4">
                                        <button
                                            onClick={() => setContributeData({ id: goal.id, amount: '' })}
                                            className="w-full py-2 border border-emerald-500/30 text-emerald-400 rounded-2xl text-sm hover:bg-emerald-500/10 transition-all"
                                        >
                                            + Dodaj środki
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
                    <div className="bg-zinc-900 border border-white/10 rounded-3xl p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-semibold mb-6">Nowy cel oszczędnościowy</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Nazwa</label>
                                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Kwota celu</label>
                                <input type="number" step="0.01" value={formData.target_amount} onChange={e => setFormData({ ...formData, target_amount: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Termin (opcjonalnie)</label>
                                <input type="date" value={formData.deadline} onChange={e => setFormData({ ...formData, deadline: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" />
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

            {/* Contribute Modal */}
            {contributeData && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setContributeData(null)}>
                    <div className="bg-zinc-900 border border-white/10 rounded-3xl p-8 w-full max-w-sm" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-semibold mb-6">Dodaj środki</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-zinc-400 mb-1">Kwota</label>
                                <input type="number" step="0.01" value={contributeData.amount} onChange={e => setContributeData({ ...contributeData, amount: e.target.value })}
                                    className="w-full bg-zinc-800 border border-white/10 rounded-2xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500/50" required />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button onClick={() => setContributeData(null)}
                                    className="flex-1 py-3 border border-white/20 rounded-2xl text-zinc-300 hover:bg-white/5">Anuluj</button>
                                <button onClick={handleContribute}
                                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl">Dodaj</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}