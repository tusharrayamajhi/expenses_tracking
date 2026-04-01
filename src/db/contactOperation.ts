// src/db/crudOperations.ts (Updated with Contacts CRUD)

import { and, eq, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema";

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// --- NEW TYPE DEFINITIONS FOR QUERIES WITH RELATIONS ---
export type TransactionWithDetails = schema.Transaction & {
  account: schema.Account;
  category: schema.Category | null;
  toAccount: schema.Account | null;
  goal: schema.Goal | null;
  // contact: schema.Contact | null; // Add this when fetching transactions with contact details
};

export type BudgetWithCategory = schema.Budget & {
  category: schema.Category;
};

export type GoalWithAccount = schema.Goal & {
  account: schema.Account | null;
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

// --- Goal Operations ---
export async function getGoalsForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<GoalWithAccount[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = (await db.query.goals.findMany({
      where: and(
        eq(schema.goals.userId, USER_ID),
        isNull(schema.goals.deletedAt),
      ),
      orderBy: [schema.goals.name],
      with: {
        account: true,
      },
    })) as GoalWithAccount[];
    console.log("Fetched goals:", result);
    return result;
  } catch (error) {
    console.error("Error fetching goals:", error);
    throw error;
  }
}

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

// --- Contacts Operations (NEW) ---

/**
 * Fetches all non-deleted contacts for a specific user.
 */
export async function getContactsForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<schema.Contact[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = await db.query.contacts.findMany({
      where: and(
        eq(schema.contacts.userId, USER_ID),
        isNull(schema.contacts.deletedAt),
      ),
      orderBy: [schema.contacts.name],
    });
    console.log("Fetched contacts:", result);
    return result;
  } catch (error) {
    console.error("Error fetching contacts:", error);
    throw error;
  }
}

/**
 * Adds a new contact for the user.
 */
export async function addContact(
  db: DrizzleDB,
  USER_ID: number,
  newContact: Omit<
    schema.Contact,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
  >,
): Promise<schema.Contact[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const insertedContact = await db
      .insert(schema.contacts)
      .values({
        ...newContact,
        userId: USER_ID,
        outstandingBalance: 0.0, // Ensure initial outstanding balance is 0
      })
      .returning();
    console.log("Contact added:", insertedContact);
    return insertedContact;
  } catch (error) {
    console.error("Error adding contact:", error);
    throw error;
  }
}

/**
 * Updates an existing contact.
 * Note: `outstandingBalance` is typically updated via transactions, not directly here.
 */
export async function updateContact(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<
    Omit<
      schema.Contact,
      | "id"
      | "userId"
      | "createdAt"
      | "updatedAt"
      | "deletedAt"
      | "outstandingBalance"
    >
  >,
): Promise<schema.Contact[]> {
  try {
    const updatedContact = await db
      .update(schema.contacts)
      .set({
        ...updatedFields,
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(schema.contacts.id, id))
      .returning();
    console.log("Contact updated:", updatedContact);
    return updatedContact;
  } catch (error) {
    console.error("Error updating contact:", error);
    throw error;
  }
}

/**
 * Soft deletes a contact by setting its `deletedAt` timestamp.
 */
export async function deleteContact(db: DrizzleDB, id: number): Promise<void> {
  try {
    await db
      .update(schema.contacts)
      .set({deletedAt: sql`(unixepoch())`})
      .where(eq(schema.contacts.id, id));
    console.log("Contact soft deleted:", id);
  } catch (error) {
    console.error("Error deleting contact:", error);
    throw error;
  }
}

// --- Transaction Operations ---
/**
 * Helper to update an account's balance.
 * Using `DrizzleDB | any` for `db` to allow passing the transaction client (tx).
 */
async function updateAccountBalance(
  db: DrizzleDB | any, // Can be DrizzleDB or a DrizzleTransaction (type `any` for simplicity here)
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
 * UPDATED: Also eager loads 'goal' and 'toAccount' relations.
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
        goal: true,
        toAccount: true,
        // contact: true, // <--- Add this once we define a ContactWithTransactions type
      },
    })) as TransactionWithDetails[];
    return result;
  } catch (error) {
    console.error("Error fetching transactions:", error);
    throw error;
  }
}

/**
 * Adds a new transaction for the user and updates account balances AND goal currentAmount.
 * UPDATED: Handles INCOME, EXPENSE, and TRANSFER logic.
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
    | "isSplit" // For now, splits are not implemented via this path
    | "tags"
    | "attachmentUrl"
  >, // 'toAccountId', 'contactId', 'goalId' are now allowed to be passed in newTransaction
): Promise<schema.Transaction[]> {
  try {
    await ensureMockUser(db, USER_ID);

    const result = await db.transaction(async (tx) => {
      // Determine categoryId: should be null for TRANSFER and other non-income/expense types
      const categoryIdForDb =
        newTransaction.type === "TRANSFER" ||
        newTransaction.type === "LENT" ||
        newTransaction.type === "BORROWED" ||
        newTransaction.type === "DEBT_REPAYMENT"
          ? null
          : newTransaction.categoryId;

      // Determine toAccountId: only present for TRANSFER type
      const toAccountIdForDb =
        newTransaction.type === "TRANSFER" ? newTransaction.toAccountId : null;

      // Determine contactId: only present for LENT, BORROWED, DEBT_REPAYMENT types
      const contactIdForDb =
        newTransaction.type === "LENT" ||
        newTransaction.type === "BORROWED" ||
        newTransaction.type === "DEBT_REPAYMENT"
          ? newTransaction.contactId
          : null;

      // --- Basic Validations for newTransaction ---
      if (newTransaction.type === "TRANSFER") {
        if (!toAccountIdForDb) {
          throw new Error(
            "Transfer transaction requires a destination account (toAccountId).",
          );
        }
        if (newTransaction.accountId === toAccountIdForDb) {
          throw new Error(
            "Source and destination accounts for a transfer cannot be the same.",
          );
        }
      }
      if (
        newTransaction.type === "LENT" ||
        newTransaction.type === "BORROWED" ||
        newTransaction.type === "DEBT_REPAYMENT"
      ) {
        if (!contactIdForDb) {
          throw new Error(
            `Transaction type '${newTransaction.type}' requires a contact.`,
          );
        }
      }
      // Ensure category is null for non-income/expense transactions if passed mistakenly
      if (
        categoryIdForDb !== null &&
        (newTransaction.type === "TRANSFER" ||
          newTransaction.type === "LENT" ||
          newTransaction.type === "BORROWED" ||
          newTransaction.type === "DEBT_REPAYMENT")
      ) {
        throw new Error(
          `Category cannot be set for '${newTransaction.type}' transactions.`,
        );
      }
      // Ensure toAccountId is null for non-transfer transactions if passed mistakenly
      if (toAccountIdForDb !== null && newTransaction.type !== "TRANSFER") {
        throw new Error(
          `Destination account cannot be set for '${newTransaction.type}' transactions.`,
        );
      }
      // Ensure contactId is null for non-debt transactions if passed mistakenly
      if (
        contactIdForDb !== null &&
        !(
          newTransaction.type === "LENT" ||
          newTransaction.type === "BORROWED" ||
          newTransaction.type === "DEBT_REPAYMENT"
        )
      ) {
        throw new Error(
          `Contact cannot be set for '${newTransaction.type}' transactions.`,
        );
      }

      const insertedTransaction = await tx
        .insert(schema.transactions)
        .values({
          ...newTransaction,
          userId: USER_ID,
          categoryId: categoryIdForDb,
          toAccountId: toAccountIdForDb,
          contactId: contactIdForDb, // Use determined contactId
          isSplit: false,
          tags: null,
          attachmentUrl: null,
        })
        .returning();

      // Destructure relevant fields from the *original* newTransaction for balance/goal/contact updates
      const {accountId, amount, type, goalId, contactId} = newTransaction; // Using newTransaction.contactId for logic

      // --- Update Account Balances ---
      if (type === "INCOME") {
        await updateAccountBalance(tx, accountId, amount, "add");
      } else if (type === "EXPENSE") {
        await updateAccountBalance(tx, accountId, amount, "subtract");
      } else if (type === "TRANSFER") {
        // We already validated toAccountIdForDb above
        await updateAccountBalance(tx, accountId, amount, "subtract"); // From source account
        await updateAccountBalance(tx, toAccountIdForDb!, amount, "add"); // To destination account
      } else if (type === "LENT") {
        // <--- NEW: LENT logic
        await updateAccountBalance(tx, accountId, amount, "subtract"); // Money leaves user's account
        await tx
          .update(schema.contacts) // Increase contact's outstanding balance
          .set({
            outstandingBalance: sql`${schema.contacts.outstandingBalance} + ${amount}`,
            updatedAt: sql`(unixepoch())`,
          })
          .where(eq(schema.contacts.id, contactId!)); // contactId is guaranteed by validation above
      } else if (type === "BORROWED") {
        // <--- NEW: BORROWED logic
        await updateAccountBalance(tx, accountId, amount, "add"); // Money enters user's account
        await tx
          .update(schema.contacts) // Decrease contact's outstanding balance (user owes less to contact)
          .set({
            outstandingBalance: sql`${schema.contacts.outstandingBalance} - ${amount}`,
            updatedAt: sql`(unixepoch())`,
          })
          .where(eq(schema.contacts.id, contactId!));
      } else if (type === "DEBT_REPAYMENT") {
        // <--- NEW: DEBT_REPAYMENT logic
        // Repayment means user either:
        // 1. Repays someone they borrowed from (money leaves user's account, contact balance increases)
        // 2. Someone repays money they lent to them (money enters user's account, contact balance decreases)
        // For simplicity, let's assume DEBT_REPAYMENT here means the user is paying back debt
        // So, money leaves user's account, contact's outstanding balance increases
        // A more robust system might need a 'direction' for repayment, or two types: 'Paid Debt' & 'Received Debt Repayment'
        // For now, let's assume DEBT_REPAYMENT means *user* is repaying *their* debt.
        // This would be like paying an expense from user's perspective, but affects contact balance.

        // Assuming DEBT_REPAYMENT means user is paying *their* debt (from BORROWED)
        // This means money leaves user's account, and the amount owed to the contact decreases.
        await updateAccountBalance(tx, accountId, amount, "subtract"); // Money leaves user's account
        await tx
          .update(schema.contacts)
          .set({
            outstandingBalance: sql`${schema.contacts.outstandingBalance} + ${amount}`, // Contact's outstanding balance decreases (becomes less negative for contact or more positive if user was owed)
            updatedAt: sql`(unixepoch())`,
          })
          .where(eq(schema.contacts.id, contactId!));
      }

      // --- Update Goal's currentAmount if linked and type is contributing ---
      if (goalId && (type === "INCOME" || type === "TRANSFER")) {
        await tx
          .update(schema.goals)
          .set({
            currentAmount: sql`${schema.goals.currentAmount} + ${amount}`,
            updatedAt: sql`(unixepoch())`,
          })
          .where(eq(schema.goals.id, goalId));
      }
      // --- END NEW ---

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
  await db.delete(schema.goals);
  await db.delete(schema.contacts); // <--- ADDED: contacts to reset
  await db.delete(schema.transactions);
  console.log("Database reset complete.");
}
