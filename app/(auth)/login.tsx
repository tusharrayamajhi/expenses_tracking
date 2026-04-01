import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Button, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../src/context/auth';

export default function Login() {
  const { signIn, hasRegisteredUser } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    const success = await signIn(email, password);
    if (!success) {
      Alert.alert("Login Failed", "Invalid email or password");
    }
  };

  const handleForget = () => {
    Alert.alert("Forget Password", "Please contact the system administrator to reset your database.");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>नमस्ते</Text>
      <Text style={styles.subtitle}>Login to your Expense Tracker</Text>

      <TextInput 
        placeholder="Email" 
        value={email} 
        onChangeText={setEmail} 
        style={styles.input} 
        keyboardType="email-address" 
        autoCapitalize="none" 
      />
      <TextInput 
        placeholder="Password" 
        value={password} 
        onChangeText={setPassword} 
        style={styles.input} 
        secureTextEntry 
      />

      <View style={styles.buttonContainer}>
        <Button title="Login" onPress={handleLogin} color="#DC143C" />
      </View>

      <TouchableOpacity onPress={handleForget}>
        <Text style={styles.link}>Forgot Password?</Text>
      </TouchableOpacity>

      {/* CONDITIONAL RENDERING: Only show signup if NO user exists in DB */}
      {!hasRegisteredUser && (
        <TouchableOpacity onPress={() => router.push('/(auth)/signup' as any)} style={{ marginTop: 20 }}>
          <Text style={styles.link}>System Reset? Create new Admin</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#DC143C', textAlign: 'center', marginBottom: 5 },
  subtitle: { fontSize: 18, color: '#666', marginBottom: 40, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 8, marginBottom: 15, fontSize: 16 },
  buttonContainer: { marginTop: 10, marginBottom: 20 },
  link: { color: '#003893', textAlign: 'center', marginTop: 10, fontWeight: '600' },
});