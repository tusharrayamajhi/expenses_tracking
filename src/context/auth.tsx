// import { eq } from 'drizzle-orm';
// import { useRouter, useSegments } from 'expo-router';
// import React, { createContext, useContext, useEffect, useState } from 'react';
// import { useDrizzle } from '../db/client';
// import { users } from '../db/schema';

// // Define the shape of our Auth Context
// interface AuthContextType {
//   signIn: (email: string, pass: string) => Promise<boolean>;
//   signOut: () => void;
//   user: any | null; // The logged-in user object
//   isLoading: boolean;
//   hasRegisteredUser: boolean; // True if a user exists in DB
//   refreshAuthStatus: () => Promise<void>;
// }

// const AuthContext = createContext<AuthContextType>({} as AuthContextType);

// // This hook allows any component to access auth state
// export function useAuth() {
//   return useContext(AuthContext);
// }

// // The Provider Wrapper
// export function AuthProvider({ children }: { children: React.ReactNode }) {
//     const db = useDrizzle()
//   const [user, setUser] = useState<any | null>(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [hasRegisteredUser, setHasRegisteredUser] = useState(false);
//   const segments = useSegments();
//   const router = useRouter();

//   // 1. Check Database on App Start
//   const refreshAuthStatus = async () => {
//     try {
//       const existingUsers = await db.select().from(users).limit(1);
//       setHasRegisteredUser(existingUsers.length > 0);
//     } catch (e) {
//       console.log("DB might be empty or not init yet", e);
//       setHasRegisteredUser(false);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     refreshAuthStatus();
//   }, []);

//   // 2. Navigation Protection Logic
//   useEffect(() => {
//     if (isLoading) return;

//     const inAuthGroup = segments[0] === '(auth)' as any;
    
//     if (!user && !inAuthGroup) {
//       // If not logged in, go to Login (or Signup if fresh)
//       if (hasRegisteredUser) {
//         router.replace('/(auth)/login' as any);
//       } else {
//         router.replace('/(auth)/signup' as any);
//       }
//     } else if (user && inAuthGroup) {
//       // If logged in, go to Home
//       router.replace('/(tabs)');
//     }
//   }, [user, segments, isLoading, hasRegisteredUser]);

//   // 3. Actions
//   const signIn = async (email: string, pass: string) => {
//     // Simple query (In production, compare Hashed Passwords!)
//     try {
//       const result = await db.select().from(users).where(eq(users.email, email));
//       if (result.length > 0) {
//         const foundUser = result[0];
//         // TODO: Use bcrypt or crypto here to verify passwordHash
//         if (foundUser.passwordHash === pass) { 
//           setUser(foundUser);
//           return true;
//         }
//       }
//       return false;
//     } catch (e) {
//       console.error(e);
//       return false;
//     }
//   };

//   const signOut = () => {
//     setUser(null);
//   };

//   return (
//     <AuthContext.Provider value={{ signIn, signOut, user, isLoading, hasRegisteredUser, refreshAuthStatus }}>
//       {children}
//     </AuthContext.Provider>
//   );
// }

import { eq } from 'drizzle-orm';
import { useRouter, useSegments } from 'expo-router';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'; // Import useMemo
import { useDrizzle } from '../db/client';
import { users } from '../db/schema';

// Define the shape of our Auth Context
interface AuthContextType {
  signIn: (email: string, pass: string) => Promise<boolean>;
  signOut: () => void;
  user: any | null; // The logged-in user object
  isLoading: boolean;
  isAuthenticated: boolean; // <--- NEW: Explicit authenticated state
  hasRegisteredUser: boolean; // True if a user exists in DB
  refreshAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

// This hook allows any component to access auth state
export function useAuth() {
  return useContext(AuthContext);
}

// The Provider Wrapper
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const db = useDrizzle();
  const [user, setUser] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasRegisteredUser, setHasRegisteredUser] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  // Calculate isAuthenticated based on user state
  const isAuthenticated = useMemo(() => user !== null, [user]); // <--- NEW: Memoized isAuthenticated

  // 1. Check Database on App Start
  const refreshAuthStatus = async () => {
    try {
      const existingUsers = await db.select().from(users).limit(1);
      setHasRegisteredUser(existingUsers.length > 0);
    } catch (e) {
      console.log("DB might be empty or not init yet", e);
      setHasRegisteredUser(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshAuthStatus();
  }, []);

  // 2. Navigation Protection Logic
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)' as any;
    
    // Use isAuthenticated here
    if (!isAuthenticated && !inAuthGroup) {
      // If not logged in, go to Login (or Signup if fresh)
      if (hasRegisteredUser) {
        router.replace('/(auth)/login' as any);
      } else {
        router.replace('/(auth)/signup' as any);
      }
    } else if (isAuthenticated && inAuthGroup) {
      // If logged in, go to Home
      router.replace('/(main_app)' as any); // Changed to (main_app) as per our new structure
    }
  }, [isAuthenticated, segments, isLoading, hasRegisteredUser, router]); // Add router to dependency array

  // 3. Actions
  const signIn = async (email: string, pass: string) => {
    // Simple query (In production, compare Hashed Passwords!)
    try {
      const result = await db.select().from(users).where(eq(users.email, email));
      if (result.length > 0) {
        const foundUser = result[0];
        // TODO: Use bcrypt or crypto here to verify passwordHash
        if (foundUser.passwordHash === pass) {
          setUser(foundUser);
          return true;
        }
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const signOut = () => {
    setUser(null);
  };

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    signIn,
    signOut,
    user,
    isLoading,
    isAuthenticated, // <--- Add to context value
    hasRegisteredUser,
    refreshAuthStatus,
  }), [signIn, signOut, user, isLoading, isAuthenticated, hasRegisteredUser, refreshAuthStatus]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}