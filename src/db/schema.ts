import { relations, sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";

const commonColumns = {
  createdAt: integer("created_at", {mode: "timestamp"}).default(
    sql`(unixepoch())`,
  ),
  updatedAt: integer("updated_at", {mode: "timestamp"})
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
  deletedAt: integer("deleted_at", {mode: "timestamp"}), // <--- Corrected this line
};

// --- 1. USERS & SETTINGS ---

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({autoIncrement: true}),
  username: text("username").unique().notNull(),
  email: text("email").unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  avatarUrl: text("avatar_url"),
  ...commonColumns,
});

export const userSettings = sqliteTable("user_settings", {
  id: integer("id").primaryKey({autoIncrement: true}),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull()
    .unique(), // One settings row per user

  currency: text("currency").default("NPR"),
  language: text("language", {enum: ["en", "ne"]}).default("en"), // English or Nepali
  theme: text("theme", {enum: ["light", "dark", "system"]}).default("system"),

  // Notification Toggles
  notifyBudget: integer("notify_budget", {mode: "boolean"}).default(true),
  notifyDebt: integer("notify_debt", {mode: "boolean"}).default(true),

  ...commonColumns,
});

// --- 2. AUDIT LOGS (Security) ---
// Tracks sensitive changes (e.g., "User X deleted Account Y")
export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({autoIncrement: true}),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),

  action: text("action", {
    enum: ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT"],
  }).notNull(),
  entity: text("entity").notNull(), // e.g., "TRANSACTION", "ACCOUNT"
  entityId: integer("entity_id").notNull(),

  // Store previous/new values as JSON string for history
  details: text("details", {mode: "json"}),

  timestamp: integer("timestamp", {mode: "timestamp"}).default(
    sql`(unixepoch())`,
  ),
});

// --- 3. ACCOUNTS & PAYMENT DETAILS ---

export const accounts = sqliteTable(
  "accounts",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),

    name: text("name").notNull(),
    type: text("type", {
      enum: ["CASH", "BANK", "WALLET", "CREDIT_CARD"],
    }).notNull(),
    provider: text("provider", {
      enum: ["NONE", "ESEWA", "KHALTI", "IME_PAY", "FONEPAY", "CONNECT_IPS"],
    }).default("NONE"),

    balance: real("balance").default(0.0),
    isIncludedInNetWorth: integer("is_included_in_net_worth", {
      mode: "boolean",
    }).default(true),

    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("accounts_user_idx").on(t.userId), // Faster user lookups
    // Ensure unique name per user, only for non-deleted records
    uniqueName: unique().on(t.userId, t.name, t.deletedAt),
  }),
);

export const paymentDetails = sqliteTable(
  "payment_details",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),

    label: text("label").notNull(),
    type: text("type", {enum: ["BANK_ACCOUNT", "WALLET", "QR_ONLY"]}).notNull(),
    providerName: text("provider_name").notNull(),
    accountName: text("account_name").notNull(),
    accountNumber: text("account_number"),
    branchName: text("branch_name"),
    qrImageUrl: text("qr_image_url"),
    isPrimary: integer("is_primary", {mode: "boolean"}).default(false),

    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("payment_details_user_idx").on(t.userId),
  }),
);

// --- 4. CONTACTS (Udharo) ---

export const contacts = sqliteTable(
  "contacts",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    outstandingBalance: real("outstanding_balance").default(0.0),
    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("contacts_user_idx").on(t.userId),
    uniqueName: unique().on(t.userId, t.name, t.deletedAt),
  }),
);

// --- 5. CATEGORIES ---

export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),
    name: text("name").notNull(),
    type: text("type", {enum: ["INCOME", "EXPENSE"]}).default("EXPENSE"),
    parentId: integer("parent_id").references((): any => categories.id),
    icon: text("icon"),
    color: text("color"),
    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("categories_user_idx").on(t.userId),
    // Prevent duplicate category names for the same user and type for non-deleted records
    uniqueName: unique().on(t.userId, t.name, t.type, t.deletedAt),
  }),
);

// --- 6. GOALS ---

export const goals = sqliteTable(
  "goals",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),
    name: text("name").notNull(),
    targetAmount: real("target_amount").notNull(),
    currentAmount: real("current_amount").default(0.0),
    targetDate: integer("target_date", {mode: "timestamp"}), // This can remain timestamp mode if you always pass Date objects
    status: text("status", {
      enum: ["IN_PROGRESS", "COMPLETED", "PAUSED"],
    }).default("IN_PROGRESS"),
    accountId: integer("account_id").references(() => accounts.id),
    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("goals_user_idx").on(t.userId),
  }),
);

// --- 7. TRANSACTIONS & SPLITS ---

export const transactions = sqliteTable(
  "transactions",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),

    amount: real("amount").notNull(), // Total amount
    type: text("type", {
      enum: [
        "INCOME",
        "EXPENSE",
        "TRANSFER",
        "LENT",
        "BORROWED",
        "DEBT_REPAYMENT",
      ],
    }).notNull(),

    accountId: integer("account_id")
      .references(() => accounts.id)
      .notNull(),
    toAccountId: integer("to_account_id").references(() => accounts.id),

    // If isSplit is true, categoryId might be null here, and details are in transaction_splits table
    categoryId: integer("category_id").references(() => categories.id),
    isSplit: integer("is_split", {mode: "boolean"}).default(false),

    contactId: integer("contact_id").references(() => contacts.id),
    goalId: integer("goal_id").references(() => goals.id),

    description: text("description"),

    // Date Handling
    date: integer("date", {mode: "timestamp"}).notNull(), // This can remain timestamp mode if you always pass Date objects
    bsDate: text("bs_date").notNull(),
    bsYear: integer("bs_year").notNull(),
    bsMonth: integer("bs_month").notNull(),

    tags: text("tags", {mode: "json"}).$type<string[]>(),
    attachmentUrl: text("attachment_url"),

    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("transactions_user_idx").on(t.userId),
    dateIdx: index("transactions_date_idx").on(t.date),
    bsYearMonthIdx: index("transactions_bs_idx").on(t.bsYear, t.bsMonth),
  }),
);

// NEW: Sub-transactions (Splits)
// Example: Transaction ID 1 (Rs 2000) -> Split 1: Food (500), Split 2: Clothes (1500)
export const transactionSplits = sqliteTable("transaction_splits", {
  id: integer("id").primaryKey({autoIncrement: true}),
  transactionId: integer("transaction_id")
    .references(() => transactions.id)
    .notNull(),
  categoryId: integer("category_id")
    .references(() => categories.id)
    .notNull(),
  amount: real("amount").notNull(),
  description: text("description"), // Specific note for this split
  ...commonColumns,
});

// --- 8. BUDGETS ---

export const budgets = sqliteTable(
  "budgets",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    bsYear: integer("bs_year").notNull(),
    bsMonth: integer("bs_month").notNull(),
    amount: real("amount").notNull(),
    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("budgets_user_idx").on(t.userId),
    // Ensure one budget per category per month (ignoring deleted)
    unq: unique().on(t.categoryId, t.bsYear, t.bsMonth, t.deletedAt),
  }),
);

// --- 9. REMINDERS ---

export const reminders = sqliteTable(
  "reminders",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: integer("user_id")
      .references(() => users.id)
      .notNull(),
    type: text("type", {
      enum: [
        "BUDGET_LIMIT",
        "DEBT_DUE",
        "BILL_PAYMENT",
        "GOAL_CONTRIBUTION",
        "GENERAL",
      ],
    }).notNull(),
    relatedId: integer("related_id"),
    title: text("title").notNull(),
    message: text("message"),
    dueDate: integer("due_date", {mode: "timestamp"}).notNull(), // This can remain timestamp mode if you always pass Date objects
    isDismissed: integer("is_dismissed", {mode: "boolean"}).default(false),
    isRead: integer("is_read", {mode: "boolean"}).default(false),
    ...commonColumns,
  },
  (t) => ({
    userIdIdx: index("reminders_user_idx").on(t.userId),
  }),
);

// --- RELATIONS ---

export const usersRelations = relations(users, ({one, many}) => ({
  settings: one(userSettings),
  accounts: many(accounts),
  paymentDetails: many(paymentDetails),
  categories: many(categories),
  transactions: many(transactions),
  contacts: many(contacts),
  goals: many(goals),
  reminders: many(reminders),
  auditLogs: many(auditLogs),
}));

export const userSettingsRelations = relations(userSettings, ({one}) => ({
  user: one(users, {fields: [userSettings.userId], references: [users.id]}),
}));

export const accountsRelations = relations(accounts, ({one, many}) => ({
  user: one(users, {fields: [accounts.userId], references: [users.id]}),
  transactions: many(transactions),
  goals: many(goals),
}));

export const transactionsRelations = relations(transactions, ({one, many}) => ({
  account: one(accounts, {
    fields: [transactions.accountId],
    references: [accounts.id],
  }),
  toAccount: one(accounts, {
    fields: [transactions.toAccountId],
    references: [accounts.id],
  }),
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  contact: one(contacts, {
    fields: [transactions.contactId],
    references: [contacts.id],
  }),
  goal: one(goals, {fields: [transactions.goalId], references: [goals.id]}),
  splits: many(transactionSplits), // Relation to splits
}));

export const transactionSplitsRelations = relations(
  transactionSplits,
  ({one}) => ({
    transaction: one(transactions, {
      fields: [transactionSplits.transactionId],
      references: [transactions.id],
    }),
    category: one(categories, {
      fields: [transactionSplits.categoryId],
      references: [categories.id],
    }),
  }),
);

export const categoriesRelations = relations(categories, ({one, many}) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "subcategories",
  }),
  children: many(categories, {relationName: "subcategories"}),
  transactions: many(transactions),
  budgets: many(budgets),
}));

export const goalsRelations = relations(goals, ({one, many}) => ({
  user: one(users, {fields: [goals.userId], references: [users.id]}),
  account: one(accounts, {
    fields: [goals.accountId],
    references: [accounts.id],
  }),
  transactions: many(transactions),
}));

export const budgetsRelations = relations(budgets, ({one}) => ({
  category: one(categories, {
    fields: [budgets.categoryId],
    references: [categories.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type UserSetting = typeof userSettings.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type PaymentDetail = typeof paymentDetails.$inferSelect;
export type Contact = typeof contacts.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type TransactionSplit = typeof transactionSplits.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
