import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query, queryOne, uuidv4 } from '../db';
import { AuthRequest, authMiddleware, generateToken } from '../middleware/auth';

const router = Router();

const DEFAULT_CATEGORIES = [
    { name: 'Jedzenie', icon: '🍔', color: '#10b981', type: 'expense' },
    { name: 'Transport', icon: '🚗', color: '#3b82f6', type: 'expense' },
    { name: 'Rozrywka', icon: '🎬', color: '#8b5cf6', type: 'expense' },
    { name: 'Subskrypcje', icon: '📺', color: '#ec4899', type: 'expense' },
    { name: 'Zakupy', icon: '🛒', color: '#f59e0b', type: 'expense' },
    { name: 'Rachunki', icon: '💡', color: '#ef4444', type: 'expense' },
    { name: 'Zdrowie', icon: '💊', color: '#14b8a6', type: 'expense' },
    { name: 'Edukacja', icon: '📚', color: '#6366f1', type: 'expense' },
    { name: 'Wynagrodzenie', icon: '💰', color: '#22c55e', type: 'income' },
    { name: 'Inne', icon: '📁', color: '#a1a1aa', type: 'expense' },
];

router.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { email, name, password } = req.body;

        if (!email || !name || !password) {
            res.status(400).json({ error: 'Email, imię i hasło są wymagane' });
            return;
        }

        const existing = await queryOne('SELECT id FROM users WHERE email = $1', [email]);
        if (existing) {
            res.status(409).json({ error: 'Użytkownik z tym emailem już istnieje' });
            return;
        }

        const id = uuidv4();
        const hashedPassword = await bcrypt.hash(password, 10);

        await query(
            'INSERT INTO users (id, email, name, password) VALUES ($1, $2, $3, $4)',
            [id, email, name, hashedPassword]
        );

        // Insert default categories
        for (const cat of DEFAULT_CATEGORIES) {
            await query(
                'INSERT INTO categories (id, user_id, name, icon, color, type, is_default) VALUES ($1, $2, $3, $4, $5, $6, 1)',
                [uuidv4(), id, cat.name, cat.icon, cat.color, cat.type]
            );
        }

        const token = generateToken(id, email);
        res.status(201).json({ token, user: { id, email, name } });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Błąd rejestracji' });
    }
});

router.post('/login', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({ error: 'Email i hasło są wymagane' });
            return;
        }

        const user = await queryOne('SELECT * FROM users WHERE email = $1', [email]);
        if (!user) {
            res.status(401).json({ error: 'Nieprawidłowy email lub hasło' });
            return;
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            res.status(401).json({ error: 'Nieprawidłowy email lub hasło' });
            return;
        }

        const token = generateToken(user.id, user.email);
        res.json({ token, user: { id: user.id, email: user.email, name: user.name, currency: user.currency } });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Błąd logowania' });
    }
});

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
    const user = await queryOne('SELECT id, email, name, currency, created_at FROM users WHERE id = $1', [req.userId]);
    if (!user) {
        res.status(404).json({ error: 'Użytkownik nie znaleziony' });
        return;
    }
    res.json({ user });
});

router.put('/profile', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, currency } = req.body;

    if (name) {
        await query("UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2", [name, req.userId]);
    }
    if (currency) {
        await query("UPDATE users SET currency = $1, updated_at = NOW() WHERE id = $2", [currency, req.userId]);
    }

    const user = await queryOne('SELECT id, email, name, currency, created_at FROM users WHERE id = $1', [req.userId]);
    res.json({ user });
});

export default router;