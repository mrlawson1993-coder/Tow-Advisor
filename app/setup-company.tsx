import { useState } from 'react';
import { router } from 'expo-router';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../src/lib/supabase';
import { theme } from '../src/theme';

export default function SetupCompanyScreen() {
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [saving, setSaving] = useState(false);

  const finish = async () => {
    if (!companyName.trim()) {
      Alert.alert('Company name required', 'Enter the towing or recovery company name.');
      return;
    }

    try {
      setSaving(true);
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error('Sign in again before creating a company.');

      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert({ name: companyName.trim() })
        .select('id')
        .single();
      if (companyError) throw companyError;

      const { error: profileError } = await supabase.from('profiles').upsert({
        id: userData.user.id,
        company_id: company.id,
        full_name: fullName.trim() || null,
        role: 'owner',
      });
      if (profileError) throw profileError;

      router.replace('/');
    } catch (error: any) {
      Alert.alert('Company setup failed', error.message ?? 'Unable to create company workspace.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.kicker}>FIRST-TIME SETUP</Text>
      <Text style={styles.title}>Create your company workspace</Text>
      <Text style={styles.copy}>TOVA will keep jobs, scene media, reports, equipment and billing separated by company.</Text>
      <TextInput style={styles.input} value={companyName} onChangeText={setCompanyName} placeholder="Company name" placeholderTextColor="#607487" />
      <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Your name" placeholderTextColor="#607487" />
      <TouchableOpacity disabled={saving} style={styles.button} onPress={finish}>
        <Text style={styles.buttonText}>{saving ? 'Creating…' : 'Create Workspace'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background, padding: 22, justifyContent: 'center', gap: 12 },
  kicker: { color: theme.colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: theme.colors.text, fontSize: 30, fontWeight: '900' },
  copy: { color: theme.colors.textMuted, fontSize: 15, lineHeight: 22, marginBottom: 6 },
  input: { minHeight: 50, backgroundColor: theme.colors.surfaceAlt, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, paddingHorizontal: 13, color: theme.colors.text },
  button: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontWeight: '900' },
});
