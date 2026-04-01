// src/db/crudOperations.ts (Updated with Budget functions)

import { and, eq, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema"; // Assuming your schema file is correctly imported

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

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
    console.log("Fetched accounts:", result);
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
    console.log("Account added:", insertedAccount);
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
    console.log("Account updated:", updatedAccount);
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
    console.log("Account soft deleted:", id);
  } catch (error) {
    console.error("Error deleting account:", error);
    throw error;
  }
}

// --- Categories Operations ---

/**
 * Fetches all non-deleted categories for a specific user.
 */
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
    console.log("Fetched categories:", result);
    return result;
  } catch (error) {
    console.error("Error fetching categories:", error);
    throw error;
  }
}

/**
 * Adds a new category for the user.
 */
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
    console.log("Category added:", insertedCategory);
    return insertedCategory;
  } catch (error) {
    console.error("Error adding category:", error);
    throw error;
  }
}

export async function updateCategory(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<
    Omit<
      schema.Category,
      "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
    >
  >,
): Promise<schema.Category[]> {
  try {
    const updatedCategory = await db
      .update(schema.categories)
      .set({
        ...updatedFields,
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(schema.categories.id, id))
      .returning();
    console.log("Category updated:", updatedCategory);
    return updatedCategory;
  } catch (error) {
    console.error("Error updating category:", error);
    throw error;
  }
}

export async function deleteCategory(db: DrizzleDB, id: number): Promise<void> {
  try {
    await db
      .update(schema.categories)
      .set({deletedAt: sql`(unixepoch())`})
      .where(eq(schema.categories.id, id));
    console.log("Category soft deleted:", id);
  } catch (error) {
    console.error("Error deleting category:", error);
    throw error;
  }
}

// --- Budget Operations (NEW) ---

/**
 * Fetches all non-deleted budgets for a specific user and optionally for a given month/year.
 * It also eagerly loads the associated category.
 */
export async function getBudgetsForUser(
  db: DrizzleDB,
  USER_ID: number,
  bsYear?: number,
  bsMonth?: number,
): Promise<schema.Budget[]> {
  try {
    await ensureMockUser(db, USER_ID); // Ensure mock user exists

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

    const result = await db.query.budgets.findMany({
      where: and(...conditions),
      with: {
        // Eagerly load the related category
        category: true,
      },
      orderBy: [
        schema.budgets.bsYear,
        schema.budgets.bsMonth,
        schema.budgets.categoryId,
      ],
    });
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

/**
 * Adds a new budget for the user.
 * This will fail if a budget already exists for the same category, month, and year for this user (due to unique constraint).
 */
export async function addBudget(
  db: DrizzleDB,
  USER_ID: number,
  newBudget: Omit<
    schema.Budget,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
  >,
): Promise<schema.Budget[]> {
  try {
    await ensureMockUser(db, USER_ID); // Ensure mock user exists
    const insertedBudget = await db
      .insert(schema.budgets)
      .values({
        ...newBudget,
        userId: USER_ID,
      })
      .returning();
    console.log("Budget added:", insertedBudget);
    return insertedBudget;
  } catch (error) {
    console.error("Error adding budget:", error);
    throw error;
  }
}

/**
 * Updates an existing budget.
 * Note: Changing categoryId, bsYear, or bsMonth could cause a unique constraint violation if a budget
 * with those new values already exists for the user.
 */
export async function updateBudget(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<
    Omit<
      schema.Budget,
      "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
    >
  >,
): Promise<schema.Budget[]> {
  try {
    const updatedBudget = await db
      .update(schema.budgets)
      .set({
        ...updatedFields,
        updatedAt: sql`(unixepoch())`, // Automatically update updatedAt
      })
      .where(eq(schema.budgets.id, id))
      .returning();
    console.log("Budget updated:", updatedBudget);
    return updatedBudget;
  } catch (error) {
    console.error("Error updating budget:", error);
    throw error;
  }
}

/**
 * Soft deletes a budget by setting its `deletedAt` timestamp.
 */
export async function deleteBudget(db: DrizzleDB, id: number): Promise<void> {
  try {
    await db
      .update(schema.budgets)
      .set({deletedAt: sql`(unixepoch())`})
      .where(eq(schema.budgets.id, id));
    console.log("Budget soft deleted:", id);
  } catch (error) {
    console.error("Error deleting budget:", error);
    throw error;
  }
}

// --- Optional: To reset the database for testing ---
export async function resetDatabase(db: DrizzleDB) {
  console.log("Resetting database...");
  await db.delete(schema.users);
  await db.delete(schema.accounts);
  await db.delete(schema.categories);
  await db.delete(schema.budgets); // Added budgets to reset
  await db.delete(schema.transactions); // Consider resetting transactions too for a clean slate
  console.log("Database reset complete.");
}
