
// app/(main_app)/_layout.tsx
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import { DarkTheme, DefaultTheme } from "@react-navigation/native";
import { Drawer } from "expo-router/drawer";
import { StyleSheet } from "react-native";
import { useAuth } from "../../src/context/auth"; // Adjust path as necessary

// IMPORT THESE COMPONENTS FOR CUSTOM DRAWER CONTENT
import {
    DrawerContentScrollView,
    DrawerItem,
    DrawerItemList,
} from "@react-navigation/drawer";

export default function DrawerLayout() {
  const colorScheme = useColorScheme();
  const { signOut, user } = useAuth(); // Assuming useAuth provides user data

  const getDrawerIcon = (
    name: keyof typeof Ionicons.glyphMap,
    focused: boolean,
    tintColorFromProps?: string // Accepting tintColor from DrawerItem/DrawerItemList
  ) => {
    const iconName = focused ? name : (`${name}-outline` as keyof typeof Ionicons.glyphMap);
    
    // Prioritize tintColor from props, otherwise use custom logic
    const iconColor = tintColorFromProps || (
      colorScheme === "dark"
        ? focused
          ? "white"
          : "#ccc"
        : focused
        ? "black"
        : "#555"
    );

    return (
      <Ionicons
        name={iconName}
        size={24}
        color={iconColor} // Use the determined color
      />
    );
  };

  return (
    <Drawer
      screenOptions={{
        headerShown: true, // You can hide this on specific screens if needed
        drawerActiveTintColor:
          colorScheme === "dark"
            ? DarkTheme.colors.primary
            : DefaultTheme.colors.primary,
        drawerInactiveTintColor: colorScheme === "dark" ? "#ccc" : "#555",
        // drawerLabelStyle: { marginLeft: -20 }, // <--- REMOVE OR ADJUST THIS
        // Let's try removing it first, as default might be better.
        // If still overlap, try a positive value like { marginLeft: 0 } or { marginLeft: 10 }
        headerStyle: {
          backgroundColor:
            colorScheme === "dark"
              ? DarkTheme.colors.card
              : DefaultTheme.colors.card,
        },
        headerTintColor:
          colorScheme === "dark"
            ? DarkTheme.colors.text
            : DefaultTheme.colors.text,
      }}
      drawerContent={(props) => (
        <ThemedView style={{ flex: 1, paddingTop: 50 }}>
          <ThemedView style={styles.drawerHeader}>
            <ThemedText type="subtitle">Welcome,</ThemedText>
            <ThemedText type="title">{user?.username || "Guest"}</ThemedText>
          </ThemedView>

          {/* RENDER DEFAULT DRAWER ITEMS ONCE */}
          <DrawerContentScrollView {...props}>
            <DrawerItemList {...props} />
          </DrawerContentScrollView>

          {/* Add a custom Logout item BELOW the default items */}
          <ThemedView style={styles.logoutContainer}>
            <DrawerItem
              label="Logout"
              // Pass color from DrawerItem props to getDrawerIcon
              icon={({ focused, color }) => getDrawerIcon("log-out", focused, color)}
              onPress={signOut}
              focused={false} // This item is never "focused" in the navigation
              style={{backgroundColor: 'transparent'}}
              pressColor={colorScheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}
              labelStyle={{ color: colorScheme === 'dark' ? '#ff0000ff' : '#ff0000ff', marginLeft: -5 }}
            />
          </ThemedView>
        </ThemedView>
      )}>

      {/* 1. This is your main content, which will be the Tabs Navigator */}
      <Drawer.Screen
        name="(tabs)" // Points to the (tabs) group
        options={{
          drawerLabel: "Home", // Label for this item in the drawer
          // Use a function for title, otherwise `user.username` will be evaluated once
          title: user?.username ? `Hello, ${user.username}` : 'Dashboard', // Header title when this item is active
          drawerIcon: ({ focused, color }) => getDrawerIcon("home", focused, color), // Pass color to getDrawerIcon
        }}
      />
      {/* 2. Other screens that will appear directly in the Drawer */}
      <Drawer.Screen
        name="categories" // Points to app/(main_app)/categories.tsx
        options={{
          drawerLabel: "Categories",
          title: "Manage Categories",
          drawerIcon: ({ focused, color }) => getDrawerIcon("folder", focused, color), // Pass color
        }}
      />
      <Drawer.Screen
        name="contacts" // Points to app/(main_app)/contacts.tsx
        options={{
          drawerLabel: "Contacts",
          title: "Contacts",
          drawerIcon: ({ focused, color }) => getDrawerIcon("people", focused, color), // Pass color
        }}
      />
      <Drawer.Screen
        name="audit-logs" // Points to app/(main_app)/settings.tsx
        options={{
          drawerLabel: "Audit",
          title: "logs",
          drawerIcon: ({ focused, color }) => getDrawerIcon("swap-horizontal", focused, color), // Pass color
        }}
      />
<Drawer.Screen
        name="payment-details" // Points to app/(main_app)/settings.tsx
        options={{
          drawerLabel: "Payment",
          title: "Payment Details",
          drawerIcon: ({ focused, color }) => getDrawerIcon("wallet", focused, color), // Pass color
        }}
      />
      <Drawer.Screen
        name="reminders" // Points to app/(main_app)/settings.tsx
        options={{
          drawerLabel: "Clock",
          title: "Reminders",
          drawerIcon: ({ focused, color }) => getDrawerIcon("notifications", focused, color), // Pass color
        }}
      />
      <Drawer.Screen
        name="settings" // Points to app/(main_app)/settings.tsx
        options={{
          drawerLabel: "Settings",
          title: "User Settings",
          drawerIcon: ({ focused, color }) => getDrawerIcon("settings", focused, color), // Pass color
        }}
      />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  drawerHeader: {
    paddingLeft: 30,
    borderBottomWidth: 1,
    borderBottomColor: "#eee", // Adjust for theme
    marginBottom: 10,
  },
  logoutContainer: {
    marginTop: "auto", // Pushes the logout button to the bottom
    borderTopWidth: 1,
    borderTopColor: "#eee", // Adjust for theme
    paddingVertical: 10
  },
});