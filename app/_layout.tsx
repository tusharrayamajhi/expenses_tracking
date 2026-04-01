// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// import { Stack } from 'expo-router';
// import { StatusBar } from 'expo-status-bar';
// import 'react-native-reanimated';

// // Imports from your existing setup
// import { useColorScheme } from '@/hooks/use-color-scheme';
// import { migrateDbIfNeeded } from '@/src/db/initialize'; // Ensure this path matches your project
// import { SQLiteProvider } from 'expo-sqlite';

// // Import the AuthProvider we just built
// // (Make sure the path '../src/context/auth' is correct relative to app/_layout.tsx)
// import { AuthProvider } from '../src/context/auth';

// export const unstable_settings = {
//   anchor: '(tabs)',
// };

// export default function RootLayout() {
//   const colorScheme = useColorScheme();

//   return (
//     // 1. Initialize Database First
//     // Make sure databaseName matches what you used in src/db/client.ts (e.g., 'nepali_expense_tracker.db')
//     <SQLiteProvider databaseName="nepali_expense_tracker.db" onInit={migrateDbIfNeeded} useSuspense>
      
//       {/* 2. Wrap the app in AuthProvider so we can check login state */}
//       <AuthProvider>

//         {/* 3. Apply Theme */}
//         <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          
//           {/* 4. Define Navigation Stack */}
//           <Stack>
//             {/* The Login/Signup Group */}
//             <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            
//             {/* The Main App (Protected) */}
//             <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            
//             {/* The Accounts Feature */}
//             {/* <Stack.Screen name="accounts" options={{ headerShown: false }} /> */}
            
//             {/* Modals */}
//             <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
//           </Stack>

//           <StatusBar style="auto" />
//         </ThemeProvider>

//       </AuthProvider>
      
//     </SQLiteProvider>
//   );
// }

import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { migrateDbIfNeeded } from '@/src/db/initialize';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { AuthProvider, useAuth } from '../src/context/auth'; // Import useAuth here too

// Expo Router uses this to determine which layout to render by default
// No longer needs 'anchor: (tabs)', it will now be 'anchor: (main_app)'
export const unstable_settings = {
  initialRouteName: '(main_app)', // Changed from (tabs)
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <SQLiteProvider databaseName="nepali_expense_tracker.db" onInit={migrateDbIfNeeded} useSuspense>
      <AuthProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <RootLayoutNav />
          <StatusBar style="auto" />
        </ThemeProvider>
      </AuthProvider>
    </SQLiteProvider>
  );
}

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const colorScheme = useColorScheme();

  // Show a loading indicator while auth state is being determined
  if (isLoading) {
    return null; // Or a splash screen component
  }

  return (
    <Stack>
      {isAuthenticated ? (
        // If authenticated, show the main app content (which now includes Drawer -> Tabs)
        <Stack.Screen name="(main_app)" options={{ headerShown: false }} />
      ) : (
        // If not authenticated, show the auth screens
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      )}
      {/* Modals, still available globally */}
      <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
    </Stack>
  );
}