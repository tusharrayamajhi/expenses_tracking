// app/(main_app)/(tabs)/_layout.tsx
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { DrawerToggleButton } from '@react-navigation/drawer'; // For hamburger icon
import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import { Tabs } from 'expo-router';
import React from 'react';
import { useAuth } from '../../../src/context/auth'; // To get user's username

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user } = useAuth(); // Access user from AuthContext

  const getTabIcon = (name: keyof typeof Ionicons.glyphMap, focused: boolean) => (
    <Ionicons
      name={focused ? name : (`${name}-outline` as keyof typeof Ionicons.glyphMap)} // Ensure outline icon when not focused
      size={24}
      color={colorScheme === 'dark' ? (focused ? 'white' : '#ccc') : (focused ? 'black' : '#555')}
    />
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false, 
      }}>

      {/* 1. Home / Dashboard Tab */}
      <Tabs.Screen
        name="index" // Corresponds to app/(main_app)/(tabs)/index.tsx
        options={{
          title: 'Home', // Tab bar label
          tabBarIcon: ({ focused }) => getTabIcon('home', focused),
        }}
      />

      {/* 2. Transactions Tab */}
      <Tabs.Screen
        name="transactions" // Corresponds to app/(main_app)/(tabs)/transactions.tsx
        options={{
          title: 'Transactions', // Tab bar label
          tabBarIcon: ({ focused }) => getTabIcon('swap-horizontal', focused), // Icon for transactions
          headerLeft: () => ( // Hamburger icon to open drawer
            <DrawerToggleButton tintColor={colorScheme === 'dark' ? DarkTheme.colors.text : DefaultTheme.colors.text} />
          ),
        }}
      />

      {/* 3. Accounts Tab */}
      <Tabs.Screen
        name="accounts" // Corresponds to app/(main_app)/(tabs)/accounts.tsx
        options={{
          title: 'Accounts', // Tab bar label
          tabBarIcon: ({ focused }) => getTabIcon('wallet', focused), // Icon for accounts
          headerLeft: () => ( // Hamburger icon to open drawer
            <DrawerToggleButton tintColor={colorScheme === 'dark' ? DarkTheme.colors.text : DefaultTheme.colors.text} />
          ),
        }}
      />

      {/* 4. Budgets Tab */}
      <Tabs.Screen
        name="budgets" // Corresponds to app/(main_app)/(tabs)/budgets.tsx
        options={{
          title: 'Budgets', // Tab bar label
          tabBarIcon: ({ focused }) => getTabIcon('pie-chart', focused), // Icon for budgets
          headerLeft: () => ( // Hamburger icon to open drawer
            <DrawerToggleButton tintColor={colorScheme === 'dark' ? DarkTheme.colors.text : DefaultTheme.colors.text} />
          ),
        }}
      />

      {/* 5. Goals Tab */}
      <Tabs.Screen
        name="goals" // Corresponds to app/(main_app)/(tabs)/goals.tsx
        options={{
          title: 'Goals', // Tab bar label
          tabBarIcon: ({ focused }) => getTabIcon('trophy', focused), // Icon for goals
          headerLeft: () => ( // Hamburger icon to open drawer
            <DrawerToggleButton tintColor={colorScheme === 'dark' ? DarkTheme.colors.text : DefaultTheme.colors.text} />
          ),
        }}
      />
    </Tabs>
  );
}