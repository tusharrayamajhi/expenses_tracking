// src/db/crudOperations.ts (Updated with Goals CRUD)

import { and, eq, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema";

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// --- NEW TYPE DEFINITIONS FOR QUERIES WITH RELATIONS ---
export type TransactionWithDetails = schema.Transaction & {
  account: schema.Account; // Transaction always has an accountId, so account is always present
  category: schema.Category | null; // categoryId can be null for some transaction types
  // Add other relations here when you implement them (e.g., toAccount, contact, goal)
  // toAccount?: schema.Account | null;
  // contact?: schema.Contact | null;
  // goal?: schema.Goal | null;
};

export type BudgetWithCategory = schema.Budget & {
  category: schema.Category; // Budget always has a categoryId, so category is always present
};

export type GoalWithAccount = schema.Goal & {
  // <--- NEW TYPE
  account: schema.Account | null; // accountId is optional for a goal
};
// --- END NEW TYPE DEFINITIONS ---

// --- User Operations (for mock user/testing) ---
export async function ensureMockUser(db: DrizzleDB, USER_ID: number) {
  try {
    const existingUser = await db.query.users.findFirst({
      where: eq(schema.users.id, USER_ID),
    });

    if (!existingUser) {
      console.log("Mock user not found, creating...");
      await db.insert(schema.users).values({
        id: USER_ID,
        username: "mockuser",
        email: "mock@example.com",
        passwordHash: "hashedpassword",
        fullName: "Mock User",
      });
      console.log("Mock user created.");
    } else {
      console.log("Mock user already exists.");
    }
  } catch (error) {
    console.error("Error ensuring mock user:", error);
  }
}

// --- Accounts Operations ---
export async function getAccountsForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<schema.Account[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = await db.query.accounts.findMany({
      where: and(
        eq(schema.accounts.userId, USER_ID),
        isNull(schema.accounts.deletedAt),
      ),
      orderBy: [schema.accounts.name],
    });
    return result;
  } catch (error) {
    console.error("Error fetching accounts:", error);
    throw error;
  }
}

export async function addAccount(
  db: DrizzleDB,
  USER_ID: number,
  newAccount: Omit<
    schema.Account,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
  >,
): Promise<schema.Account[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const insertedAccount = await db
      .insert(schema.accounts)
      .values({
        ...newAccount,
        userId: USER_ID,
      })
      .returning();
    return insertedAccount;
  } catch (error) {
    console.error("Error adding account:", error);
    throw error;
  }
}

export async function updateAccount(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<
    Omit<
      schema.Account,
      "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
    >
  >,
): Promise<schema.Account[]> {
  try {
    const updatedAccount = await db
      .update(schema.accounts)
      .set({
        ...updatedFields,
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(schema.accounts.id, id))
      .returning();
    return updatedAccount;
  } catch (error) {
    console.error("Error updating account:", error);
    throw error;
  }
}

export async function deleteAccount(db: DrizzleDB, id: number): Promise<void> {
  try {
    await db
      .update(schema.accounts)
      .set({deletedAt: sql`(unixepoch())`})
      .where(eq(schema.accounts.id, id));
  } catch (error) {
    console.error("Error deleting account:", error);
    throw error;
  }
}

// --- Categories Operations ---
export async function getCategoriesForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<schema.Category[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = await db.query.categories.findMany({
      where: and(
        eq(schema.categories.userId, USER_ID),
        isNull(schema.categories.deletedAt),
      ),
      orderBy: [schema.categories.name],
    });
    return result;
  } catch (error) {
    console.error("Error fetching categories:", error);
    throw error;
  }
}

export async function addCategory(
  db: DrizzleDB,
  USER_ID: number,
  newCategory: Omit<
    schema.Category,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
  >,
): Promise<schema.Category[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const insertedCategory = await db
      .insert(schema.categories)
      .values({
        ...newCategory,
        userId: USER_ID,
      })
      .returning();
    return insertedCategory;
  } catch (error) {
    console.error("Error adding category:", error);
    throw error;
  }
}

// --- Budget Operations ---
export async function getBudgetsForUser(
  db: DrizzleDB,
  USER_ID: number,
  bsYear?: number,
  bsMonth?: number,
): Promise<BudgetWithCategory[]> {
  try {
    await ensureMockUser(db, USER_ID);

    const conditions = [
      eq(schema.budgets.userId, USER_ID),
      isNull(schema.budgets.deletedAt),
    ];

    if (bsYear !== undefined) {
      conditions.push(eq(schema.budgets.bsYear, bsYear));
    }
    if (bsMonth !== undefined) {
      conditions.push(eq(schema.budgets.bsMonth, bsMonth));
    }

    const result = (await db.query.budgets.findMany({
      where: and(...conditions),
      with: {
        category: true,
      },
      orderBy: [
        schema.budgets.bsYear,
        schema.budgets.bsMonth,
        schema.budgets.categoryId,
      ],
    })) as BudgetWithCategory[];
    console.log(
      `Fetched budgets for user ${USER_ID} (Year: ${bsYear}, Month: ${bsMonth}):`,
      result,
    );
    return result;
  } catch (error) {
    console.error("Error fetching budgets:", error);
    throw error;
  }
}

// --- Goal Operations (NEW) ---

/**
 * Fetches all non-deleted goals for a specific user, with related account data.
 */
export async function getGoalsForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<GoalWithAccount[]> {
  // <--- Using new type
  try {
    await ensureMockUser(db, USER_ID);
    const result = (await db.query.goals.findMany({
      where: and(
        eq(schema.goals.userId, USER_ID),
        isNull(schema.goals.deletedAt),
      ),
      orderBy: [schema.goals.name],
      with: {
        // Eager load the associated account (if any)
        account: true,
      },
    })) as GoalWithAccount[]; // <--- Explicit cast
    console.log("Fetched goals:", result);
    return result;
  } catch (error) {
    console.error("Error fetching goals:", error);
    throw error;
  }
}

/**
 * Adds a new goal for the user.
 */
export async function addGoal(
  db: DrizzleDB,
  USER_ID: number,
  newGoal: Omit<
    schema.Goal,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
  >,
): Promise<schema.Goal[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const insertedGoal = await db
      .insert(schema.goals)
      .values({
        ...newGoal,
        userId: USER_ID,
      })
      .returning();
    console.log("Goal added:", insertedGoal);
    return insertedGoal;
  } catch (error) {
    console.error("Error adding goal:", error);
    throw error;
  }
}

/**
 * Updates an existing goal.
 */
export async function updateGoal(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<
    Omit<schema.Goal, "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt">
  >,
): Promise<schema.Goal[]> {
  try {
    const updatedGoal = await db
      .update(schema.goals)
      .set({
        ...updatedFields,
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(schema.goals.id, id))
      .returning();
    console.log("Goal updated:", updatedGoal);
    return updatedGoal;
  } catch (error) {
    console.error("Error updating goal:", error);
    throw error;
  }
}

/**
 * Soft deletes a goal by setting its `deletedAt` timestamp.
 */
export async function deleteGoal(db: DrizzleDB, id: number): Promise<void> {
  try {
    await db
      .update(schema.goals)
      .set({deletedAt: sql`(unixepoch())`})
      .where(eq(schema.goals.id, id));
    console.log("Goal soft deleted:", id);
  } catch (error) {
    console.error("Error deleting goal:", error);
    throw error;
  }
}

// --- Transaction Operations ---
/**
 * Helper to update an account's balance.
 */
async function updateAccountBalance(
  db: DrizzleDB | any,
  accountId: number,
  amount: number,
  operation: "add" | "subtract",
) {
  const operator = operation === "add" ? sql`+` : sql`-`;
  await db
    .update(schema.accounts)
    .set({
      balance: sql`${schema.accounts.balance} ${operator} ${amount}`,
      updatedAt: sql`(unixepoch())`,
    })
    .where(eq(schema.accounts.id, accountId));
}

/**
 * Fetches all non-deleted transactions for a specific user, with related account and category data.
 */
export async function getTransactionsForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<TransactionWithDetails[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = (await db.query.transactions.findMany({
      where: and(
        eq(schema.transactions.userId, USER_ID),
        isNull(schema.transactions.deletedAt),
      ),
      orderBy: [schema.transactions.date, schema.transactions.createdAt],
      with: {
        account: true,
        category: true,
      },
    })) as TransactionWithDetails[];
    return result;
  } catch (error) {
    console.error("Error fetching transactions:", error);
    throw error;
  }
}

/**
 * Adds a new transaction for the user and updates account balances.
 * Currently simplified for INCOME/EXPENSE.
 */
export async function addTransaction(
  db: DrizzleDB,
  USER_ID: number,
  newTransaction: Omit<
    schema.Transaction,
    | "id"
    | "userId"
    | "createdAt"
    | "updatedAt"
    | "deletedAt" // Common
    | "toAccountId"
    | "contactId"
    | "goalId"
    | "isSplit"
    | "tags"
    | "attachmentUrl" // Simplified for now
  >,
): Promise<schema.Transaction[]> {
  try {
    await ensureMockUser(db, USER_ID);

    const result = await db.transaction(async (tx) => {
      const insertedTransaction = await tx
        .insert(schema.transactions)
        .values({
          ...newTransaction,
          userId: USER_ID,
          isSplit: false,
          toAccountId: null,
          contactId: null,
          goalId: null,
          tags: null,
          attachmentUrl: null,
        })
        .returning();

      const {accountId, amount, type} = newTransaction;

      if (type === "INCOME") {
        await updateAccountBalance(tx, accountId, amount, "add");
      } else if (type === "EXPENSE") {
        await updateAccountBalance(tx, accountId, amount, "subtract");
      }
      return insertedTransaction;
    });

    console.log("Transaction added:", result);
    return result;
  } catch (error) {
    console.error("Error adding transaction:", error);
    throw error;
  }
}

export async function getSpentAmountForCategoryAndPeriod(
  db: DrizzleDB,
  USER_ID: number,
  categoryId: number,
  bsYear: number,
  bsMonth: number,
): Promise<number> {
  try {
    await ensureMockUser(db, USER_ID);

    const result = await db
      .select({totalSpent: sql<number>`sum(${schema.transactions.amount})`})
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.userId, USER_ID),
          eq(schema.transactions.categoryId, categoryId),
          eq(schema.transactions.bsYear, bsYear),
          eq(schema.transactions.bsMonth, bsMonth),
          eq(schema.transactions.type, "EXPENSE"),
          isNull(schema.transactions.deletedAt),
        ),
      );
    return result[0]?.totalSpent || 0;
  } catch (error) {
    console.error(
      `Error fetching spent amount for category ${categoryId}, Year ${bsYear}, Month ${bsMonth}:`,
      error,
    );
    throw error;
  }
}

// --- Optional: To reset the database for testing ---
export async function resetDatabase(db: DrizzleDB) {
  console.log("Resetting database...");
  await db.delete(schema.users);
  await db.delete(schema.accounts);
  await db.delete(schema.categories);
  await db.delete(schema.budgets);
  await db.delete(schema.goals); // <--- ADDED goals to reset
  await db.delete(schema.transactions);
  console.log("Database reset complete.");
}
