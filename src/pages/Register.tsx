import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Banknote, Mail, Lock, User as UserIcon, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../lib/store';

export default function Register() {
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuthStore();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await register(email, name, password);
            navigate('/dashboard');
        } catch (err: any) {
            setError(err.message || 'Błąd rejestracji');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
            <div className="w-full max-w-md">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center gap-x-3 mb-6">
                        <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center">
                            <Banknote className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-semibold tracking-tighter text-4xl text-white">finora</span>
                    </div>
                    <h1 className="text-3xl font-semibold text-white">Załóż konto</h1>
                    <p className="text-zinc-400 mt-2">Zacznij kontrolować swoje finanse</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-5 py-3 rounded-2xl">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-2">Imię</label>
                        <div className="relative">
                            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-zinc-900 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                                placeholder="Jan Kowalski"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-2">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-zinc-900 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                                placeholder="jan@example.com"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-2">Hasło</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-zinc-900 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                                placeholder="Min. 6 znaków"
                                required
                                minLength={6}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-2xl flex items-center justify-center gap-x-2 transition-all disabled:opacity-50"
                    >
                        {loading ? 'Rejestracja...' : 'Załóż konto'}
                        <ArrowRight className="w-5 h-5" />
                    </button>
                </form>

                <p className="text-center text-zinc-500 mt-8">
                    Masz już konto?{' '}
                    <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-medium">
                        Zaloguj się
                    </Link>
                </p>
            </div>
        </div>
    );
}