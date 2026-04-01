// src/db/crudOperations.ts (Updated with Category functions)

import { and, eq, isNull, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// --- User Operations (for mock user/testing) ---
export async function ensureMockUser(db: DrizzleDB, USER_ID: number) {
  try {
    const existingUser = await db.query.users.findFirst({
      where: eq(schema.users.id, USER_ID),
    });

    if (!existingUser) {
      console.log('Mock user not found, creating...');
      await db.insert(schema.users).values({
        id: USER_ID,
        username: 'mockuser',
        email: 'mock@example.com',
        passwordHash: 'hashedpassword',
        fullName: 'Mock User',
      });
      console.log('Mock user created.');
    } else {
      console.log('Mock user already exists.');
    }
  } catch (error) {
    console.error('Error ensuring mock user:', error);
  }
}

// --- Accounts Operations --- (Keep as is from previous conversation)
export async function getAccountsForUser(db: DrizzleDB, USER_ID: number): Promise<schema.Account[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = await db.query.accounts.findMany({
      where: and(
        eq(schema.accounts.userId, USER_ID),
        isNull(schema.accounts.deletedAt)
      ),
      orderBy: [schema.accounts.name],
    });
    console.log('Fetched accounts:', result);
    return result;
  } catch (error) {
    console.error('Error fetching accounts:', error);
    throw error;
  }
}

export async function addAccount(
  db: DrizzleDB,
  USER_ID: number,
  newAccount: Omit<schema.Account, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'deletedAt'>
): Promise<schema.Account[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const insertedAccount = await db.insert(schema.accounts).values({
      ...newAccount,
      userId: USER_ID,
    }).returning();
    console.log('Account added:', insertedAccount);
    return insertedAccount;
  } catch (error) {
    console.error('Error adding account:', error);
    throw error;
  }
}

export async function updateAccount(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<Omit<schema.Account, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'deletedAt'>>
): Promise<schema.Account[]> {
  try {
    const updatedAccount = await db.update(schema.accounts)
      .set({
        ...updatedFields,
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(schema.accounts.id, id))
      .returning();
    console.log('Account updated:', updatedAccount);
    return updatedAccount;
  } catch (error) {
    console.error('Error updating account:', error);
    throw error;
  }
}

export async function deleteAccount(db: DrizzleDB, id: number): Promise<void> {
  try {
    await db.update(schema.accounts)
      .set({ deletedAt: sql`(unixepoch())` })
      .where(eq(schema.accounts.id, id));
    console.log('Account soft deleted:', id);
  } catch (error) {
    console.error('Error deleting account:', error);
    throw error;
  }
}

// --- Categories Operations (NEW) ---

/**
 * Fetches all non-deleted categories for a specific user.
 */
export async function getCategoriesForUser(db: DrizzleDB, USER_ID: number): Promise<schema.Category[]> {
  try {
    await ensureMockUser(db, USER_ID); // Ensure mock user exists
    const result = await db.query.categories.findMany({
      where: and(
        eq(schema.categories.userId, USER_ID),
        isNull(schema.categories.deletedAt)
      ),
      orderBy: [schema.categories.name],
    });
    console.log('Fetched categories:', result);
    return result;
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw error;
  }
}

/**
 * Adds a new category for the user.
 */
export async function addCategory(
  db: DrizzleDB,
  USER_ID: number,
  newCategory: Omit<schema.Category, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'deletedAt'>
): Promise<schema.Category[]> {
  try {
    await ensureMockUser(db, USER_ID); // Ensure mock user exists
    const insertedCategory = await db.insert(schema.categories).values({
      ...newCategory,
      userId: USER_ID,
    }).returning();
    console.log('Category added:', insertedCategory);
    return insertedCategory;
  } catch (error) {
    console.error('Error adding category:', error);
    throw error;
  }
}

// --- Optional: To reset the database for testing ---
export async function resetDatabase(db: DrizzleDB) {
  console.log('Resetting database...');
  await db.delete(schema.users);
  await db.delete(schema.accounts);
  await db.delete(schema.categories); // Add categories to reset
  console.log('Database reset complete.');
}