import { Router, Response } from 'express';
import { query, queryOne } from '../db';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/overview', async (req: AuthRequest, res: Response): Promise<void> => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];

    const currentExpenses = await queryOne(
        "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date >= $2",
        [req.userId, currentMonth]
    );

    const currentIncome = await queryOne(
        "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date >= $2",
        [req.userId, currentMonth]
    );

    const lastExpenses = await queryOne(
        "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date >= $2 AND date < $3",
        [req.userId, lastMonth, currentMonth]
    );

    const lastIncome = await queryOne(
        "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date >= $2 AND date < $3",
        [req.userId, lastMonth, currentMonth]
    );

    const categoryBreakdown = await query(
        `SELECT c.id, c.name, c.icon, c.color, COALESCE(SUM(t.amount), 0) as total, COUNT(t.id) as count
         FROM categories c
         LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = $1 AND t.date >= $2
         WHERE c.user_id = $3 AND c.type = 'expense'
         GROUP BY c.id, c.name, c.icon, c.color
         ORDER BY total DESC`,
        [req.userId, currentMonth, req.userId]
    );

    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStart = d.toISOString().split('T')[0];
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0).toISOString().split('T')[0];

        const exp = await queryOne(
            "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date >= $2 AND date <= $3",
            [req.userId, monthStart, monthEnd]
        );

        const inc = await queryOne(
            "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date >= $2 AND date <= $3",
            [req.userId, monthStart, monthEnd]
        );

        monthlyData.push({
            month: `${d.getMonth() + 1}/${d.getFullYear()}`,
            expenses: exp?.total || 0,
            income: inc?.total || 0,
        });
    }

    const subSpending = await queryOne(
        "SELECT COALESCE(SUM(amount), 0) as total FROM subscriptions WHERE user_id = $1 AND active = 1",
        [req.userId]
    );

    const topMerchants = await query(
        `SELECT merchant, SUM(amount) as total, COUNT(*) as count
         FROM transactions WHERE user_id = $1 AND type = 'expense' AND merchant != '' AND date >= $2
         GROUP BY merchant ORDER BY total DESC LIMIT 10`,
        [req.userId, currentMonth]
    );

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysPassed = now.getDate();
    const avgDailyExpense = daysPassed > 0 ? (currentExpenses?.total || 0) / daysPassed : 0;
    const forecastExpenses = avgDailyExpense * daysInMonth;

    res.json({
        currentMonth: {
            expenses: currentExpenses?.total || 0,
            income: currentIncome?.total || 0,
            balance: (currentIncome?.total || 0) - (currentExpenses?.total || 0),
        },
        lastMonth: {
            expenses: lastExpenses?.total || 0,
            income: lastIncome?.total || 0,
            balance: (lastIncome?.total || 0) - (lastExpenses?.total || 0),
        },
        changes: {
            expenses: (lastExpenses?.total || 0) > 0 ? (((currentExpenses?.total || 0) - (lastExpenses?.total || 0)) / (lastExpenses?.total || 0) * 100).toFixed(1) : "0",
            income: (lastIncome?.total || 0) > 0 ? (((currentIncome?.total || 0) - (lastIncome?.total || 0)) / (lastIncome?.total || 0) * 100).toFixed(1) : "0",
        },
        categoryBreakdown,
        monthlyTrend: monthlyData,
        subscriptionsMonthly: subSpending?.total || 0,
        topMerchants,
        forecast: {
            projectedExpenses: Math.round(forecastExpenses),
            remaining: Math.round(forecastExpenses - (currentExpenses?.total || 0)),
            daysLeft: daysInMonth - daysPassed,
        },
    });
});

router.get('/trends', async (req: AuthRequest, res: Response): Promise<void> => {
    const { period } = req.query;
    const now = new Date();
    let startDate: string;

    if (period === 'year') {
        const d = new Date(now.getFullYear() - 1, now.getMonth(), 1);
        startDate = d.toISOString().split('T')[0];
    } else {
        startDate = `${now.getFullYear()}-01-01`;
    }

    const trends = await query(
        `SELECT TO_CHAR(date, 'YYYY-MM') as month, type, SUM(amount) as total, COUNT(*) as count 
         FROM transactions WHERE user_id = $1 AND date >= $2 
         GROUP BY month, type ORDER BY month ASC`,
        [req.userId, startDate]
    );

    res.json({ trends });
});

export default router;