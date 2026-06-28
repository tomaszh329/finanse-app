import { Router, Response } from 'express';
import { query, queryOne, uuidv4 } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const subscriptions = await query(
        'SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY next_payment_date ASC',
        [req.userId]
    );
    res.json({ subscriptions });
});

router.get('/upcoming', async (req: AuthRequest, res: Response): Promise<void> => {
    const now = new Date().toISOString().split('T')[0];
    const in30Days = new Date();
    in30Days.setDate(in30Days.getDate() + 30);
    const endDate = in30Days.toISOString().split('T')[0];

    const upcoming = await query(
        'SELECT * FROM subscriptions WHERE user_id = $1 AND active = 1 AND next_payment_date BETWEEN $2 AND $3 ORDER BY next_payment_date ASC',
        [req.userId, now, endDate]
    );

    const totalUpcoming = upcoming.reduce((sum: number, s: any) => sum + s.amount, 0);
    res.json({ subscriptions: upcoming, totalUpcoming });
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, amount, currency, billing_cycle, next_payment_date, category, notes } = req.body;

    if (!name || !amount || !next_payment_date) {
        res.status(400).json({ error: 'Nazwa, kwota i data kolejnej płatności są wymagane' });
        return;
    }

    const id = uuidv4();
    await query(
        'INSERT INTO subscriptions (id, user_id, name, amount, currency, billing_cycle, next_payment_date, category, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [id, req.userId, name, amount, currency || 'PLN', billing_cycle || 'monthly', next_payment_date, category || 'Subskrypcje', notes || '']
    );

    const subscription = await queryOne('SELECT * FROM subscriptions WHERE id = $1', [id]);
    res.status(201).json({ subscription });
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const existing = await queryOne('SELECT * FROM subscriptions WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!existing) {
        res.status(404).json({ error: 'Subskrypcja nie znaleziona' });
        return;
    }

    const { name, amount, currency, billing_cycle, next_payment_date, category, notes, active } = req.body;
    await query(
        'UPDATE subscriptions SET name = $1, amount = $2, currency = $3, billing_cycle = $4, next_payment_date = $5, category = $6, notes = $7, active = $8 WHERE id = $9',
        [
            name || existing.name,
            amount ?? existing.amount,
            currency || existing.currency,
            billing_cycle || existing.billing_cycle,
            next_payment_date || existing.next_payment_date,
            category || existing.category,
            notes ?? existing.notes,
            active !== undefined ? (active ? 1 : 0) : existing.active,
            req.params.id
        ]
    );

    const subscription = await queryOne('SELECT * FROM subscriptions WHERE id = $1', [req.params.id]);
    res.json({ subscription });
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await query('DELETE FROM subscriptions WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (result.length === 0) {
        res.status(404).json({ error: 'Subskrypcja nie znaleziona' });
        return;
    }
    res.json({ success: true });
});

export default router;