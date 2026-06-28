import { Router, Response } from 'express';
import { query } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/csv', async (req: AuthRequest, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    let sql = `SELECT t.date, t.type, t.amount, t.currency, t.merchant, t.description, c.name as category, t.payment_method, t.note
               FROM transactions t
               LEFT JOIN categories c ON t.category_id = c.id
               WHERE t.user_id = $1`;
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
    sql += ' ORDER BY t.date DESC';

    const transactions = await query(sql, params);

    const headers = 'Data;Typ;Kwota;Waluta;Miejsce;Opis;Kategoria;Metoda płatności;Notatka';
    const rows = transactions.map((t: any) =>
        `${t.date};${t.type};${t.amount};${t.currency};${t.merchant || ''};${t.description || ''};${t.category || ''};${t.payment_method || ''};${t.note || ''}`
    );

    const csv = [headers, ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=finora-transactions.csv');
    res.send('\uFEFF' + csv);
});

router.get('/excel', async (req: AuthRequest, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    let sql = `SELECT t.date, t.type, t.amount, t.currency, t.merchant, t.description, c.name as category, t.payment_method, t.note
               FROM transactions t
               LEFT JOIN categories c ON t.category_id = c.id
               WHERE t.user_id = $1`;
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
    sql += ' ORDER BY t.date DESC';

    const transactions = await query(sql, params);

    const headers = 'Data;Typ;Kwota;Waluta;Miejsce;Opis;Kategoria;Metoda płatności;Notatka';
    const rows = transactions.map((t: any) =>
        `${t.date};${t.type};${t.amount};${t.currency};${t.merchant || ''};${t.description || ''};${t.category || ''};${t.payment_method || ''};${t.note || ''}`
    );

    const csv = [headers, ...rows].join('\n');

    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=finora-transactions.xls');
    res.send('\uFEFF' + csv);
});

export default router;