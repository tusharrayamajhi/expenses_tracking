// src/db/crudOperations.ts (Updated with Payment Details CRUD)

import { and, eq, isNull, not, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema";

type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// --- NEW TYPE DEFINITIONS FOR QUERIES WITH RELATIONS ---
export type TransactionWithDetails = schema.Transaction & {
  account: schema.Account;
  category: schema.Category | null;
  toAccount: schema.Account | null;
  goal: schema.Goal | null;
  contact: schema.Contact | null;
};

export type BudgetWithCategory = schema.Budget & {
  category: schema.Category;
};

export type GoalWithAccount = schema.Goal & {
  account: schema.Account | null;
};

export type PaymentDetailWithUser = schema.PaymentDetail & {
  // user: schema.User; // Uncomment if you add a 'user' relation to paymentDetailsRelations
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

// --- Contacts Operations ---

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

// --- Payment Details Operations (NEW) ---

/**
 * Fetches all non-deleted payment details for a specific user.
 */
export async function getPaymentDetailsForUser(
  db: DrizzleDB,
  USER_ID: number,
): Promise<schema.PaymentDetail[]> {
  try {
    await ensureMockUser(db, USER_ID);
    const result = await db.query.paymentDetails.findMany({
      where: and(
        eq(schema.paymentDetails.userId, USER_ID),
        isNull(schema.paymentDetails.deletedAt),
      ),
      orderBy: [schema.paymentDetails.label],
    });
    console.log("Fetched payment details:", result);
    return result;
  } catch (error) {
    console.error("Error fetching payment details:", error);
    throw error;
  }
}

/**
 * Adds a new payment detail for the user.
 * Handles `isPrimary` logic: if new detail is primary, existing primary details of the same type are unset.
 */
export async function addPaymentDetail(
  db: DrizzleDB,
  USER_ID: number,
  newPaymentDetail: Omit<
    schema.PaymentDetail,
    "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
  >,
): Promise<schema.PaymentDetail[]> {
  try {
    await ensureMockUser(db, USER_ID);

    const result = await db.transaction(async (tx) => {
      // If the new payment detail is marked as primary, unset other primaries of the same type
      if (newPaymentDetail.isPrimary) {
        await tx
          .update(schema.paymentDetails)
          .set({isPrimary: false, updatedAt: sql`(unixepoch())`})
          .where(
            and(
              eq(schema.paymentDetails.userId, USER_ID),
              eq(schema.paymentDetails.type, newPaymentDetail.type),
              eq(schema.paymentDetails.isPrimary, true),
            ),
          );
      }

      const insertedDetail = await tx
        .insert(schema.paymentDetails)
        .values({
          ...newPaymentDetail,
          userId: USER_ID,
        })
        .returning();
      return insertedDetail;
    });

    console.log("Payment detail added:", result);
    return result;
  } catch (error) {
    console.error("Error adding payment detail:", error);
    throw error;
  }
}

export async function updatePaymentDetail(
  db: DrizzleDB,
  id: number,
  updatedFields: Partial<
    Omit<
      schema.PaymentDetail,
      "id" | "userId" | "createdAt" | "updatedAt" | "deletedAt"
    >
  >,
): Promise<schema.PaymentDetail[]> {
  try {
    const result = await db.transaction(async (tx) => {
      // First, get the current payment detail to know its type and current userId
      const currentDetail = await tx.query.paymentDetails.findFirst({
        where: eq(schema.paymentDetails.id, id),
      });

      if (!currentDetail) {
        throw new Error(`Payment detail with ID ${id} not found.`);
      }

      // Determine the type for comparison. If type is being updated, use new type, else current.
      const detailTypeToCompare = updatedFields.type || currentDetail.type;

      // If the detail is being updated to be primary (or was primary and its type changed)
      // we need to unset any other primary details of that *new* type.
      if (updatedFields.isPrimary === true) {
        await tx
          .update(schema.paymentDetails)
          .set({isPrimary: false, updatedAt: sql`(unixepoch())`})
          .where(
            and(
              eq(schema.paymentDetails.userId, currentDetail.userId), // Use the userId of the current detail
              eq(schema.paymentDetails.type, detailTypeToCompare), // Use the type (potentially updated)
              eq(schema.paymentDetails.isPrimary, true),
              not(eq(schema.paymentDetails.id, id)), // <--- Exclude the current detail itself
            ),
          );
      }

      const updatedDetail = await tx
        .update(schema.paymentDetails)
        .set({
          ...updatedFields,
          updatedAt: sql`(unixepoch())`, // Ensure updatedAt is always current
        })
        .where(eq(schema.paymentDetails.id, id))
        .returning();

      return updatedDetail;
    });
    console.log("Payment detail updated:", result);
    return result;
  } catch (error) {
    console.error("Error updating payment detail:", error);
    throw error;
  }
}

/**
 * Soft deletes a payment detail by setting its `deletedAt` timestamp.
 */
export async function deletePaymentDetail(
  db: DrizzleDB,
  id: number,
): Promise<void> {
  try {
    await db
      .update(schema.paymentDetails)
      .set({deletedAt: sql`(unixepoch())`})
      .where(eq(schema.paymentDetails.id, id));
    console.log("Payment detail soft deleted:", id);
  } catch (error) {
    console.error("Error deleting payment detail:", error);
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
 * Helper to update a contact's outstanding balance.
 * @param db The Drizzle database instance or transaction client.
 * @param contactId The ID of the contact.
 * @param amount The amount to adjust the outstanding balance by.
 * @param operation 'increase' means contact owes you more (balance becomes more positive).
 *                  'decrease' means contact owes you less (balance becomes more negative, or less positive).
 */
async function updateContactOutstandingBalance(
  db: DrizzleDB | any,
  contactId: number,
  amount: number,
  operation: "increase" | "decrease", // 'increase' means contact owes user more (positive movement)
) {
  const operator = operation === "increase" ? sql`+` : sql`-`;
  await db
    .update(schema.contacts)
    .set({
      outstandingBalance: sql`${schema.contacts.outstandingBalance} ${operator} ${amount}`,
      updatedAt: sql`(unixepoch())`,
    })
    .where(eq(schema.contacts.id, contactId));
}

/**
 * Fetches all non-deleted transactions for a specific user, with related account and category data.
 * UPDATED: Also eager loads 'goal', 'toAccount', and 'contact' relations.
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
        contact: true, // <--- ADDED: Eagerly load the 'contact'
      },
    })) as TransactionWithDetails[];
    return result;
  } catch (error) {
    console.error("Error fetching transactions:", error);
    throw error;
  }
}

/**
 * Adds a new transaction for the user and updates account balances, goal currentAmount, and contact outstanding balance.
 * UPDATED: Handles INCOME, EXPENSE, TRANSFER, LENT, BORROWED, and DEBT_REPAYMENT logic.
 */
export async function addTransaction(
  db: DrizzleDB,
  USER_ID: number,
  newTransaction: Omit<
    // Removed contactId, toAccountId, goalId from Omit list as they can now be passed
    schema.Transaction,
    | "id"
    | "userId"
    | "createdAt"
    | "updatedAt"
    | "deletedAt" // Common
    | "isSplit" // For now, splits are not implemented via this path
    | "tags"
    | "attachmentUrl"
  >,
): Promise<schema.Transaction[]> {
  try {
    await ensureMockUser(db, USER_ID);

    const result = await db.transaction(async (tx) => {
      // Determine categoryId: should be null for specific transaction types
      const nonCategorizedTypes = [
        "TRANSFER",
        "LENT",
        "BORROWED",
        "DEBT_REPAYMENT",
      ];
      const categoryIdForDb = nonCategorizedTypes.includes(newTransaction.type)
        ? null
        : newTransaction.categoryId;

      // Determine toAccountId: only present for TRANSFER type
      const toAccountIdForDb =
        newTransaction.type === "TRANSFER" ? newTransaction.toAccountId : null;

      // Determine contactId: only present for debt-related types
      const debtRelatedTypes = ["LENT", "BORROWED", "DEBT_REPAYMENT"];
      const contactIdForDb = debtRelatedTypes.includes(newTransaction.type)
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
        if (categoryIdForDb !== null) {
          // Transfers should not have a category
          throw new Error(
            "Category cannot be set for 'TRANSFER' transactions.",
          );
        }
      } else if (debtRelatedTypes.includes(newTransaction.type)) {
        if (!contactIdForDb) {
          throw new Error(
            `Transaction type '${newTransaction.type}' requires a contact.`,
          );
        }
        if (categoryIdForDb !== null) {
          // Debt transactions should not have a category
          throw new Error(
            `Category cannot be set for '${newTransaction.type}' transactions.`,
          );
        }
        if (toAccountIdForDb !== null) {
          // Debt transactions are not transfers
          throw new Error(
            `Destination account cannot be set for '${newTransaction.type}' transactions.`,
          );
        }
      } else {
        // INCOME, EXPENSE
        if (newTransaction.categoryId === null) {
          throw new Error(
            `Transaction type '${newTransaction.type}' requires a category.`,
          );
        }
        if (toAccountIdForDb !== null) {
          // Income/Expense are not transfers
          throw new Error(
            `Destination account cannot be set for '${newTransaction.type}' transactions.`,
          );
        }
        if (contactIdForDb !== null) {
          // Income/Expense are not debt-related
          throw new Error(
            `Contact cannot be set for '${newTransaction.type}' transactions.`,
          );
        }
      }
      // General validation for goalId
      if (
        newTransaction.goalId !== null &&
        !(
          newTransaction.type === "INCOME" || newTransaction.type === "TRANSFER"
        )
      ) {
        throw new Error(
          `Goal can only be linked to 'INCOME' or 'TRANSFER' transactions.`,
        );
      }

      const insertedTransaction = await tx
        .insert(schema.transactions)
        .values({
          ...newTransaction,
          userId: USER_ID,
          categoryId: categoryIdForDb,
          toAccountId: toAccountIdForDb,
          contactId: contactIdForDb,
          isSplit: false, // Default for now
          tags: null, // Default for now
          attachmentUrl: null, // Default for now
        })
        .returning();

      // Destructure relevant fields from the *original* newTransaction for balance/goal/contact updates
      // Using newTransaction.contactId and newTransaction.toAccountId for logic, as they are passed
      const {accountId, amount, type, goalId} = newTransaction;

      // --- Update Account Balances and Contact Outstanding Balance ---
      if (type === "INCOME") {
        await updateAccountBalance(tx, accountId, amount, "add");
      } else if (type === "EXPENSE") {
        await updateAccountBalance(tx, accountId, amount, "subtract");
      } else if (type === "TRANSFER") {
        await updateAccountBalance(tx, accountId, amount, "subtract"); // From source account
        await updateAccountBalance(tx, toAccountIdForDb!, amount, "add"); // To destination account
      } else if (type === "LENT") {
        await updateAccountBalance(tx, accountId, amount, "subtract"); // Money leaves user's account
        await updateContactOutstandingBalance(
          tx,
          contactIdForDb!,
          amount,
          "increase",
        ); // Contact owes you more
      } else if (type === "BORROWED") {
        await updateAccountBalance(tx, accountId, amount, "add"); // Money enters user's account
        await updateContactOutstandingBalance(
          tx,
          contactIdForDb!,
          amount,
          "decrease",
        ); // Contact owes you less (you owe them more)
      } else if (type === "DEBT_REPAYMENT") {
        // This assumes DEBT_REPAYMENT means *the user is paying back a debt they owe*.
        // So, money leaves the user's account, and the amount *they* owe to the contact decreases.
        // In terms of 'outstandingBalance' (what contact owes YOU), this increases it towards positive.
        await updateAccountBalance(tx, accountId, amount, "subtract"); // Money leaves user's account
        await updateContactOutstandingBalance(
          tx,
          contactIdForDb!,
          amount,
          "increase",
        ); // Contact's outstanding balance increases (user owes them less, which is like contact owing user more relatively)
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

// export async function getBudgetsForUser(
//   db: DrizzleDB,
//   USER_ID: number,
//   bsYear?: number,
//   bsMonth?: number,
// ): Promise<BudgetWithCategory[]> {
//   try {
//     await ensureMockUser(db, USER_ID);

//     const conditions = [
//       eq(schema.budgets.userId, USER_ID),
//       isNull(schema.budgets.deletedAt),
//     ];

//     if (bsYear !== undefined) {
//       conditions.push(eq(schema.budgets.bsYear, bsYear));
//     }
//     if (bsMonth !== undefined) {
//       conditions.push(eq(schema.budgets.bsMonth, bsMonth));
//     }

//     const result = (await db.query.budgets.findMany({
//       where: and(...conditions),
//       with: {
//         category: true,
//       },
//       orderBy: [
//         schema.budgets.bsYear,
//         schema.budgets.bsMonth,
//         schema.budgets.categoryId,
//       ],
//     })) as BudgetWithCategory[];
//     console.log(
//       `Fetched budgets for user ${USER_ID} (Year: ${bsYear}, Month: ${bsMonth}):`,
//       result,
//     );
//     return result;
//   } catch (error) {
//     console.error("Error fetching budgets:", error);
//     throw error;
//   }
// }

// --- Optional: To reset the database for testing ---
export async function resetDatabase(db: DrizzleDB) {
  console.log("Resetting database...");
  await db.delete(schema.users);
  await db.delete(schema.accounts);
  await db.delete(schema.categories);
  await db.delete(schema.budgets);
  await db.delete(schema.goals);
  await db.delete(schema.contacts);
  await db.delete(schema.paymentDetails); // <--- ADDED: paymentDetails to reset
  await db.delete(schema.transactions);
  console.log("Database reset complete.");
}
