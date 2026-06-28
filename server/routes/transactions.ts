import { Router, Response } from 'express';
import { query, queryOne, uuidv4 } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const { startDate, endDate, categoryId, type, search, limit, offset } = req.query;

    let sql = `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color 
               FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.user_id = $1`;
    const params: any[] = [req.userId];
    let paramIndex = 2;

    if (startDate) {
        sql += ` AND t.date >= $${paramIndex++}`;
        params.push(startDate);
    }
    if (endDate) {
        sql += ` AND t.date <= $${paramIndex++}`;
        params.push(endDate);
    }
    if (categoryId) {
        sql += ` AND t.category_id = $${paramIndex++}`;
        params.push(categoryId);
    }
    if (type) {
        sql += ` AND t.type = $${paramIndex++}`;
        params.push(type);
    }
    if (search) {
        sql += ` AND (t.description ILIKE $${paramIndex} OR t.merchant ILIKE $${paramIndex})`;
        params.push(`%${search}%`);
        paramIndex++;
    }

    sql += ' ORDER BY t.date DESC, t.created_at DESC';

    if (limit) {
        sql += ` LIMIT $${paramIndex++}`;
        params.push(parseInt(limit as string));
    }
    if (offset) {
        sql += ` OFFSET $${paramIndex++}`;
        params.push(parseInt(offset as string));
    }

    const transactions = await query(sql, params);
    res.json({ transactions });
});

router.get('/stats', async (req: AuthRequest, res: Response): Promise<void> => {
    const { period } = req.query;
    const now = new Date();
    let startDate: string;

    if (period === 'week') {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        startDate = d.toISOString().split('T')[0];
    } else if (period === 'month') {
        startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    } else if (period === 'year') {
        startDate = `${now.getFullYear()}-01-01`;
    } else {
        startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    }

    const totalExpenses = await queryOne(
        'SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = $2 AND date >= $3',
        [req.userId, 'expense', startDate]
    );

    const totalIncome = await queryOne(
        'SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = $2 AND date >= $3',
        [req.userId, 'income', startDate]
    );

    const byCategory = await query(
        `SELECT c.id, c.name, c.icon, c.color, COALESCE(SUM(t.amount), 0) as total, COUNT(t.id) as count
         FROM categories c
         LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = $1 AND t.date >= $2
         WHERE c.user_id = $3 AND c.type = 'expense'
         GROUP BY c.id, c.name, c.icon, c.color
         ORDER BY total DESC`,
        [req.userId, startDate, req.userId]
    );

    const dailyTotals = await query(
        `SELECT date, 
                SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expenses,
                SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income
         FROM transactions
         WHERE user_id = $1 AND date >= $2
         GROUP BY date
         ORDER BY date ASC`,
        [req.userId, startDate]
    );

    res.json({
        totalExpenses: totalExpenses?.total || 0,
        totalIncome: totalIncome?.total || 0,
        balance: (totalIncome?.total || 0) - (totalExpenses?.total || 0),
        byCategory,
        dailyTotals,
    });
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const { amount, currency, description, merchant, type, date, category_id, payment_method, note } = req.body;

    if (amount === undefined || !date) {
        res.status(400).json({ error: 'Kwota i data są wymagane' });
        return;
    }

    const id = uuidv4();
    await query(
        `INSERT INTO transactions (id, user_id, category_id, amount, currency, description, merchant, type, date, payment_method, note)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [id, req.userId, category_id || null, amount, currency || 'PLN', description || '', merchant || '', type || 'expense', date, payment_method || 'card', note || '']
    );

    const transaction = await queryOne(
        `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color 
         FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = $1`,
        [id]
    );
    res.status(201).json({ transaction });
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const existing = await queryOne('SELECT * FROM transactions WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!existing) {
        res.status(404).json({ error: 'Transakcja nie znaleziona' });
        return;
    }

    const { amount, currency, description, merchant, type, date, category_id, payment_method, note } = req.body;
    await query(
        `UPDATE transactions SET amount = $1, currency = $2, description = $3, merchant = $4, type = $5, date = $6, category_id = $7, payment_method = $8, note = $9, updated_at = NOW()
         WHERE id = $10`,
        [
            amount ?? existing.amount,
            currency || existing.currency,
            description ?? existing.description,
            merchant ?? existing.merchant,
            type || existing.type,
            date || existing.date,
            category_id ?? existing.category_id,
            payment_method || existing.payment_method,
            note ?? existing.note,
            req.params.id
        ]
    );

    const transaction = await queryOne(
        `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color 
         FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = $1`,
        [req.params.id]
    );
    res.json({ transaction });
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await query('DELETE FROM transactions WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (result.length === 0) {
        res.status(404).json({ error: 'Transakcja nie znaleziona' });
        return;
    }
    res.json({ success: true });
});

export default router;