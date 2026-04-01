// src/db/crudOperations.ts
import { and, eq, isNull, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/expo-sqlite'; // Only for DrizzleDB type
import * as schema from './schema'; // Adjust the path to your schema

//   const { signOut, user } = useAuth(); // Assuming useAuth provides user data
// Define DrizzleDB type from useDrizzle.ts or locally if you prefer
type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// --- CRUD Helper Functions for Accounts ---

// Mock User ID for demonstration (replace with actual auth context in a real app)
// const MOCK_USER_ID = user.id;

/**
 * Ensures the mock user exists. In a real app, users would be created via auth.
 */
export async function ensureMockUser(db: DrizzleDB,USER_ID:number) {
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

/**
 * Fetches all non-deleted accounts for a specific user.
 */
export async function getAccountsForUser(db: DrizzleDB,USER_ID:number): Promise<schema.Account[]> {
  try {
    // Ensure mock user exists before fetching accounts
    await ensureMockUser(db,USER_ID); // Pass db instance here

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

/**
 * Adds a new account for the user.
 */
export async function addAccount(
  db: DrizzleDB,
  USER_ID:number,
  newAccount: Omit<schema.Account, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'deletedAt'>
): Promise<schema.Account[]> {
  try {
    // Ensure mock user exists before adding accounts
    await ensureMockUser(db,USER_ID); // Pass db instance here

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

/**
 * Updates an existing account.
 */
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

/**
 * Soft deletes an account.
 */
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

// Optional: To reset the database for testing
export async function resetDatabase(db: DrizzleDB) {
  console.log('Resetting database...');
  await db.delete(schema.users);
  await db.delete(schema.accounts);
  console.log('Database reset complete.');
}