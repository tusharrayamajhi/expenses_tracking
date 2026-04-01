// src/db/homeOperations.ts
import { and, desc, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema";

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

export interface HomeStats {
    totalBalance: number;
    totalIncome: number;
    totalExpense: number;
    savingsRate: number;
}

export interface BudgetOverview {
    id: number;
    categoryName: string;
    categoryIcon: string | null;
    categoryColor: string | null;
    budgetAmount: number;
    spentAmount: number;
    percentage: number;
}

export interface RecentTransaction {
    id: number;
    description: string | null;
    amount: number;
    type: schema.Transaction["type"];
    date: Date;
    categoryName: string | null;
    categoryIcon: string | null;
    categoryColor: string | null;
    accountName: string;
}

export interface GoalProgress {
    id: number;
    name: string;
    targetAmount: number;
    currentAmount: number;
    percentage: number;
    status: schema.Goal["status"];
}

export interface HomeData {
    stats: HomeStats;
    accounts: schema.Account[];
    recentTransactions: RecentTransaction[];
    budgetOverviews: BudgetOverview[];
    goals: GoalProgress[];
    bsYear: number;
    bsMonth: number;
}

// Helper: get current BS year/month (simplified — use a proper library in production)
function getCurrentBSDate(): { bsYear: number; bsMonth: number } {
    // Nepal is ~56-57 years ahead of AD. For now use a static offset.
    // In production, use a proper AD-to-BS conversion library.
    const now = new Date();
    const adYear = now.getFullYear();
    const adMonth = now.getMonth() + 1;

    // Rough conversion: BS year ≈ AD year + 56 (varies by month)
    const bsYear = adMonth >= 4 ? adYear + 57 : adYear + 56;
    // BS month starts mid-April; rough mapping
    const bsMonth = ((adMonth + 8) % 12) + 1;

    return { bsYear, bsMonth };
}

/**
 * Fetches all data needed for the home screen in parallel.
 */
export async function getHomeData(
    db: DrizzleDB,
    userId: number
): Promise<HomeData> {
    const { bsYear, bsMonth } = getCurrentBSDate();

    const [accounts, recentTransactions, budgets, goals] = await Promise.all([
        fetchAccounts(db, userId),
        fetchRecentTransactions(db, userId, 5),
        fetchBudgetOverviews(db, userId, bsYear, bsMonth),
        fetchGoalProgress(db, userId),
    ]);

    // Calculate stats from transactions this month
    const stats = await fetchMonthlyStats(db, userId, bsYear, bsMonth);

    return {
        stats,
        accounts,
        recentTransactions,
        budgetOverviews: budgets,
        goals,
        bsYear,
        bsMonth,
    };
}

async function fetchAccounts(
    db: DrizzleDB,
    userId: number
): Promise<schema.Account[]> {
    return db.query.accounts.findMany({
        where: and(
            eq(schema.accounts.userId, userId),
            isNull(schema.accounts.deletedAt)
        ),
        orderBy: [desc(schema.accounts.balance)],
    });
}

async function fetchMonthlyStats(
    db: DrizzleDB,
    userId: number,
    bsYear: number,
    bsMonth: number
): Promise<HomeStats> {
    const txns = await db.query.transactions.findMany({
        where: and(
            eq(schema.transactions.userId, userId),
            eq(schema.transactions.bsYear, bsYear),
            eq(schema.transactions.bsMonth, bsMonth),
            isNull(schema.transactions.deletedAt)
        ),
    });

    let totalIncome = 0;
    let totalExpense = 0;

    for (const t of txns) {
        if (t.type === "INCOME") totalIncome += t.amount;
        else if (t.type === "EXPENSE") totalExpense += t.amount;
    }

    const savingsRate =
        totalIncome > 0
            ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100)
            : 0;

    // Total balance across all accounts
    const accounts = await db.query.accounts.findMany({
        where: and(
            eq(schema.accounts.userId, userId),
            isNull(schema.accounts.deletedAt),
            eq(schema.accounts.isIncludedInNetWorth, true)
        ),
    });

    const totalBalance = accounts.reduce((sum, a) => sum + (a.balance ?? 0), 0);

    return { totalBalance, totalIncome, totalExpense, savingsRate };
}

async function fetchRecentTransactions(
    db: DrizzleDB,
    userId: number,
    limit: number
): Promise<RecentTransaction[]> {
    const txns = await db.query.transactions.findMany({
        where: and(
            eq(schema.transactions.userId, userId),
            isNull(schema.transactions.deletedAt)
        ),
        orderBy: [desc(schema.transactions.date)],
        limit,
        with: {
            category: true,
            account: true,
        },
    });

    return txns.map((t) => ({
        id: t.id,
        description: t.description,
        amount: t.amount,
        type: t.type,
        date: t.date!,
        categoryName: t.category?.name ?? null,
        categoryIcon: t.category?.icon ?? null,
        categoryColor: t.category?.color ?? null,
        accountName: t.account?.name ?? "Unknown",
    }));
}

async function fetchBudgetOverviews(
    db: DrizzleDB,
    userId: number,
    bsYear: number,
    bsMonth: number
): Promise<BudgetOverview[]> {
    const budgets = await db.query.budgets.findMany({
        where: and(
            eq(schema.budgets.userId, userId),
            eq(schema.budgets.bsYear, bsYear),
            eq(schema.budgets.bsMonth, bsMonth),
            isNull(schema.budgets.deletedAt)
        ),
        with: { category: true },
        orderBy: [schema.budgets.categoryId],
    });

    // For each budget, fetch total spent
    const results: BudgetOverview[] = [];

    for (const budget of budgets) {
        const spent = await db.query.transactions.findMany({
            where: and(
                eq(schema.transactions.userId, userId),
                eq(schema.transactions.categoryId, budget.categoryId),
                eq(schema.transactions.bsYear, bsYear),
                eq(schema.transactions.bsMonth, bsMonth),
                eq(schema.transactions.type, "EXPENSE"),
                isNull(schema.transactions.deletedAt)
            ),
        });

        const spentAmount = spent.reduce((sum, t) => sum + t.amount, 0);
        const percentage = Math.min(
            Math.round((spentAmount / budget.amount) * 100),
            100
        );

        results.push({
            id: budget.id,
            categoryName: budget.category?.name ?? "Uncategorized",
            categoryIcon: budget.category?.icon ?? null,
            categoryColor: budget.category?.color ?? null,
            budgetAmount: budget.amount,
            spentAmount,
            percentage,
        });
    }

    return results;
}

async function fetchGoalProgress(
    db: DrizzleDB,
    userId: number
): Promise<GoalProgress[]> {
    const goals = await db.query.goals.findMany({
        where: and(
            eq(schema.goals.userId, userId),
            isNull(schema.goals.deletedAt)
        ),
        orderBy: [desc(schema.goals.currentAmount)],
        limit: 3,
    });

    return goals.map((g) => ({
        id: g.id,
        name: g.name,
        targetAmount: g.targetAmount,
        currentAmount: g.currentAmount ?? 0,
        percentage: Math.min(
            Math.round(((g.currentAmount ?? 0) / g.targetAmount) * 100),
            100
        ),
        status: g.status ?? "IN_PROGRESS",
    }));
}