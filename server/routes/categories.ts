import { Router, Response } from 'express';
import { query, queryOne, uuidv4 } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const categories = await query('SELECT * FROM categories WHERE user_id = $1 ORDER BY type, name', [req.userId]);
    res.json({ categories });
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, icon, color, type } = req.body;
    if (!name) {
        res.status(400).json({ error: 'Nazwa kategorii jest wymagana' });
        return;
    }
    const id = uuidv4();
    await query(
        'INSERT INTO categories (id, user_id, name, icon, color, type) VALUES ($1, $2, $3, $4, $5, $6)',
        [id, req.userId, name, icon || '📁', color || '#10b981', type || 'expense']
    );

    const category = await queryOne('SELECT * FROM categories WHERE id = $1', [id]);
    res.status(201).json({ category });
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, icon, color, budget_limit } = req.body;
    const existing = await queryOne('SELECT * FROM categories WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!existing) {
        res.status(404).json({ error: 'Kategoria nie znaleziona' });
        return;
    }
    await query(
        'UPDATE categories SET name = $1, icon = $2, color = $3, budget_limit = $4 WHERE id = $5',
        [name || existing.name, icon || existing.icon, color || existing.color, budget_limit ?? existing.budget_limit, req.params.id]
    );

    const category = await queryOne('SELECT * FROM categories WHERE id = $1', [req.params.id]);
    res.json({ category });
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await query('DELETE FROM categories WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (result.length === 0) {
        res.status(404).json({ error: 'Kategoria nie znaleziona' });
        return;
    }
    res.json({ success: true });
});

export default router;