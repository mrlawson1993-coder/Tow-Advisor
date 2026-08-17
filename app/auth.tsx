import { useState } from 'react';
import { router } from 'expo-router';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { isSupabaseConfigured, supabase } from '../src/lib/supabase';
import { theme } from '../src/theme';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const checkConfig = () => {
    if (isSupabaseConfigured) return true;
    Alert.alert('Connect Supabase first', 'Create .env from .env.example and add your project URL and publishable key.');
    return false;
  };

  const signIn = async () => {
    if (!checkConfig()) return;
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      router.replace('/');
    } catch (error: any) {
      Alert.alert('Sign in failed', error.message ?? 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const signUp = async () => {
    if (!checkConfig()) return;
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
      if (error) throw error;
      if (data.session) {
        router.replace('/setup-company');
      } else {
        Alert.alert('Check your email', 'Confirm the account, then sign in to finish company setup.');
      }
    } catch (error: any) {
      Alert.alert('Sign up failed', error.message ?? 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <Text style={styles.eyebrow}>VEHICLE RECOVERY ADVISOR</Text>
        <Text style={styles.logo}>TOVA</Text>
        <Text style={styles.subtitle}>Sign in to your towing company workspace.</Text>

        <View style={styles.card}>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Email"
            placeholderTextColor="#607487"
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Password"
            placeholderTextColor="#607487"
          />
          <TouchableOpacity disabled={loading} style={styles.primary} onPress={signIn}>
            <Text style={styles.primaryText}>{loading ? 'Working…' : 'Sign In'}</Text>
          </TouchableOpacity>
          <TouchableOpacity disabled={loading} style={styles.secondary} onPress={signUp}>
            <Text style={styles.secondaryText}>Create TOVA Account</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1, justifyContent: 'center', padding: 22, gap: 8 },
  eyebrow: { color: theme.colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  logo: { color: theme.colors.text, fontSize: 50, fontWeight: '900' },
  subtitle: { color: theme.colors.textMuted, fontSize: 15, marginBottom: 18 },
  card: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.lg, padding: 16, gap: 12 },
  input: { minHeight: 50, backgroundColor: theme.colors.surfaceAlt, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, paddingHorizontal: 13, color: theme.colors.text },
  primary: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '900' },
  secondary: { borderWidth: 1, borderColor: theme.colors.primary, borderRadius: theme.radius.md, paddingVertical: 14, alignItems: 'center' },
  secondaryText: { color: theme.colors.primary, fontWeight: '800' },
});
