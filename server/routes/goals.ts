import { Router, Response } from 'express';
import { query, queryOne, uuidv4 } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const goals = await query(
        'SELECT * FROM savings_goals WHERE user_id = $1 ORDER BY completed ASC, deadline ASC',
        [req.userId]
    );
    res.json({ goals });
});

router.get('/net-worth', async (req: AuthRequest, res: Response): Promise<void> => {
    const totalSavings = await queryOne(
        'SELECT COALESCE(SUM(current_amount), 0) as total FROM savings_goals WHERE user_id = $1',
        [req.userId]
    );

    const balance = await queryOne(
        `SELECT (COALESCE((SELECT SUM(amount) FROM transactions WHERE user_id = $1 AND type = 'income'), 0) -
                COALESCE((SELECT SUM(amount) FROM transactions WHERE user_id = $2 AND type = 'expense'), 0)) as balance`,
        [req.userId, req.userId]
    );

    res.json({
        totalSavings: totalSavings?.total || 0,
        totalDebt: 0,
        netWorth: (totalSavings?.total || 0) + (balance?.balance || 0),
        balance: balance?.balance || 0,
    });
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, target_amount, deadline, icon, color, auto_save_amount, auto_save_frequency } = req.body;

    if (!name || !target_amount) {
        res.status(400).json({ error: 'Nazwa i kwota celu są wymagane' });
        return;
    }

    const id = uuidv4();
    await query(
        'INSERT INTO savings_goals (id, user_id, name, target_amount, deadline, icon, color, auto_save_amount, auto_save_frequency) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [id, req.userId, name, target_amount, deadline || null, icon || '🎯', color || '#10b981', auto_save_amount || 0, auto_save_frequency || 'monthly']
    );

    const goal = await queryOne('SELECT * FROM savings_goals WHERE id = $1', [id]);
    res.status(201).json({ goal });
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const existing = await queryOne('SELECT * FROM savings_goals WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!existing) {
        res.status(404).json({ error: 'Cel nie znaleziony' });
        return;
    }

    const { name, target_amount, current_amount, deadline, icon, color, auto_save_amount, auto_save_frequency, completed } = req.body;
    await query(
        'UPDATE savings_goals SET name = $1, target_amount = $2, current_amount = $3, deadline = $4, icon = $5, color = $6, auto_save_amount = $7, auto_save_frequency = $8, completed = $9 WHERE id = $10',
        [
            name || existing.name,
            target_amount ?? existing.target_amount,
            current_amount ?? existing.current_amount,
            deadline !== undefined ? deadline : existing.deadline,
            icon || existing.icon,
            color || existing.color,
            auto_save_amount ?? existing.auto_save_amount,
            auto_save_frequency || existing.auto_save_frequency,
            completed !== undefined ? (completed ? 1 : 0) : existing.completed,
            req.params.id
        ]
    );

    const goal = await queryOne('SELECT * FROM savings_goals WHERE id = $1', [req.params.id]);
    res.json({ goal });
});

router.post('/:id/contribute', async (req: AuthRequest, res: Response): Promise<void> => {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
        res.status(400).json({ error: 'Kwota wpłaty musi być większa od 0' });
        return;
    }

    const existing = await queryOne('SELECT * FROM savings_goals WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!existing) {
        res.status(404).json({ error: 'Cel nie znaleziony' });
        return;
    }

    const newAmount = Math.min(parseFloat(existing.current_amount) + amount, existing.target_amount);
    const completed = newAmount >= existing.target_amount ? 1 : 0;

    await query('UPDATE savings_goals SET current_amount = $1, completed = $2 WHERE id = $3', [newAmount, completed, req.params.id]);

    const goal = await queryOne('SELECT * FROM savings_goals WHERE id = $1', [req.params.id]);
    res.json({ goal });
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await query('DELETE FROM savings_goals WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (result.length === 0) {
        res.status(404).json({ error: 'Cel nie znaleziony' });
        return;
    }
    res.json({ success: true });
});

export default router;