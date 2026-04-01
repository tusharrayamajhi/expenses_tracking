import { router } from 'expo-router';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
// import * as SecureStore from 'expo-secure-store'; // Uncomment if you use SecureStore

export default function SettingsScreen() {

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Log Out", 
          style: "destructive", // Makes the button red on iOS
          onPress: performLogout 
        }
      ]
    );
  };

  const performLogout = async () => {
    try {
      // 1. Clear any stored tokens or user data
      // await SecureStore.deleteItemAsync('user_token'); 
      
      console.log("User logged out");

      // 2. Navigate back to Login
      // 'replace' is important: it prevents the user from pressing "Back" to return to the app
      router.replace('/(auth)/login'); 

    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Settings</Text>

      {/* Other Settings Items would go here... */}
      <View style={styles.section}>
        <Text style={styles.info}>Version 1.0.0</Text>
      </View>

      {/* The Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
    justifyContent: 'space-between' // Pushes logout to bottom (optional)
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    marginTop: 40,
  },
  section: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  info: {
    color: '#666',
  },
  logoutButton: {
    backgroundColor: '#fee2e2', // Light red background
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ef4444'
  },
  logoutText: {
    color: '#dc2626', // Dark red text
    fontWeight: 'bold',
    fontSize: 16,
  }
});