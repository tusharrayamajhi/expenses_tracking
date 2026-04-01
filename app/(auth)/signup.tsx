import { useState } from 'react';
import { ActivityIndicator, Alert, Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../../src/context/auth';
import { useDrizzle } from "../../src/db/client";
import { users, userSettings } from '../../src/db/schema';

export default function Signup() {
  const db = useDrizzle()
    const { signIn, refreshAuthStatus } = useAuth();
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSignup = async () => {
    if (!username || !email || !password) {
      return Alert.alert("Error", "Please fill all fields");
    }

    setIsSubmitting(true);
    try {
      // 1. Create the User
      const newUser = await db.insert(users).values({
        username,
        email,
        passwordHash: password, // Note: Use hashing in production!
        fullName,
      }).returning();

      // 2. Initialize Default Settings for this user
      if (newUser[0]) {
        await db.insert(userSettings).values({
          userId: newUser[0].id,
          currency: 'NPR',
          language: 'en',
        });
      }

      // 3. Update Auth Context so the app knows a user exists now
      await refreshAuthStatus();

      // 4. Auto Login
      await signIn(email, password);

    } catch (error: any) {
      console.error(error);
      Alert.alert("Signup Failed", error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to Expense Tracker</Text>
      <Text style={styles.subtitle}>Setup your admin account</Text>

      <TextInput placeholder="Full Name" value={fullName} onChangeText={setFullName} style={styles.input} />
      <TextInput placeholder="Username" value={username} onChangeText={setUsername} style={styles.input} autoCapitalize="none" />
      <TextInput placeholder="Email" value={email} onChangeText={setEmail} style={styles.input} keyboardType="email-address" autoCapitalize="none" />
      <TextInput placeholder="Password" value={password} onChangeText={setPassword} style={styles.input} secureTextEntry />

      {isSubmitting ? (
        <ActivityIndicator size="large" color="#DC143C" />
      ) : (
        <Button title="Create Account & Setup Database" onPress={handleSignup} color="#DC143C" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 8, marginBottom: 15, fontSize: 16 },
});