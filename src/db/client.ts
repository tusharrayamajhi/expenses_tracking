import { drizzle } from 'drizzle-orm/expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import * as schema from './schema'; // Import all your tables

// 1. Define the Return Type (so TypeScript knows what 'db' is)
type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;

// 2. Create the Hook
export const useDrizzle = (): DrizzleDB => {
  // Get the raw connection from <SQLiteProvider>
  const expoDb = useSQLiteContext();

  // Return the Drizzle instance with schema config
  // Passing { schema } enables the query builder syntax (db.query.todos.findMany)
  return drizzle(expoDb, { schema });
};