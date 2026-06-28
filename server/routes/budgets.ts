import { Router, Response } from 'express';
import { query, queryOne, uuidv4 } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const budgets = await query(
        `SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
         FROM budgets b
         LEFT JOIN categories c ON b.category_id = c.id
         WHERE b.user_id = $1
         ORDER BY b.created_at DESC`,
        [req.userId]
    );
    res.json({ budgets });
});

router.get('/with-progress', async (req: AuthRequest, res: Response): Promise<void> => {
    const now = new Date().toISOString().split('T')[0];
    const budgets = await query(
        `SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color,
                COALESCE(
                    (SELECT SUM(t.amount) FROM transactions t
                     WHERE t.category_id = b.category_id AND t.user_id = $1 AND t.type = 'expense'
                     AND t.date >= b.start_date AND t.date <= b.end_date),
                0) as current_spent
         FROM budgets b
         LEFT JOIN categories c ON b.category_id = c.id
         WHERE b.user_id = $2 AND b.end_date >= $3
         ORDER BY b.end_date ASC`,
        [req.userId, req.userId, now]
    );

    const result = budgets.map((b: any) => ({
        ...b,
        spent: parseFloat(b.current_spent) || 0,
        percentage: b.amount > 0 ? Math.min(Math.round(((parseFloat(b.current_spent) || 0) / b.amount) * 100), 100) : 0,
        remaining: Math.max(b.amount - (parseFloat(b.current_spent) || 0), 0),
    }));

    res.json({ budgets: result });
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, amount, category_id, period, start_date, end_date } = req.body;

    if (!name || !amount || !start_date || !end_date) {
        res.status(400).json({ error: 'Nazwa, kwota, data rozpoczęcia i zakończenia są wymagane' });
        return;
    }

    const id = uuidv4();
    await query(
        'INSERT INTO budgets (id, user_id, category_id, name, amount, period, start_date, end_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [id, req.userId, category_id || null, name, amount, period || 'monthly', start_date, end_date]
    );

    const budget = await queryOne('SELECT * FROM budgets WHERE id = $1', [id]);
    res.status(201).json({ budget });
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const existing = await queryOne('SELECT * FROM budgets WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!existing) {
        res.status(404).json({ error: 'Budżet nie znaleziony' });
        return;
    }

    const { name, amount, category_id, period, start_date, end_date } = req.body;
    await query(
        'UPDATE budgets SET name = $1, amount = $2, category_id = $3, period = $4, start_date = $5, end_date = $6 WHERE id = $7',
        [
            name || existing.name,
            amount ?? existing.amount,
            category_id ?? existing.category_id,
            period || existing.period,
            start_date || existing.start_date,
            end_date || existing.end_date,
            req.params.id
        ]
    );

    const budget = await queryOne('SELECT * FROM budgets WHERE id = $1', [req.params.id]);
    res.json({ budget });
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await query('DELETE FROM budgets WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (result.length === 0) {
        res.status(404).json({ error: 'Budżet nie znaleziony' });
        return;
    }
    res.json({ success: true });
});

export default router;