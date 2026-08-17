import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { isSupabaseConfigured, supabase } from '../src/lib/supabase';
import { theme } from '../src/theme';

export default function HomeScreen() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    async function bootstrap() {
      if (!isSupabaseConfigured) {
        if (alive) setChecking(false);
        return;
      }
      const { data } = await supabase.auth.getUser();
      if (!alive) return;
      if (!data.user) {
        router.replace('/auth');
        return;
      }
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', data.user.id).maybeSingle();
      if (!profile?.company_id) {
        router.replace('/setup-company');
        return;
      }
      setChecking(false);
    }
    bootstrap();
    return () => { alive = false; };
  }, []);

  if (checking) {
    return <View style={styles.loading}><ActivityIndicator color={theme.colors.primary} /></View>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View>
          <Text style={styles.eyebrow}>VEHICLE RECOVERY ADVISOR</Text>
          <Text style={styles.logo}>TOVA</Text>
          <Text style={styles.tagline}>From scene. To report. To revenue.</Text>
          {!isSupabaseConfigured ? <Text style={styles.devNote}>Local UI mode • connect Supabase before saving jobs.</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recovery Command Center</Text>
          <Text style={styles.cardText}>Start a recovery job, capture scene photos and facts, then preserve the work in one company job record.</Text>
          <TouchableOpacity activeOpacity={0.85} style={styles.primaryButton} onPress={() => router.push('/new-recovery')}>
            <Text style={styles.primaryButtonText}>+ Start New Recovery</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.flowRow}>
          {['SCENE', 'ASSESS', 'RECOVER', 'REPORT', 'BILL'].map((item, index) => (
            <View key={item} style={styles.flowItem}>
              <View style={styles.flowDot} />
              <Text style={styles.flowText}>{item}</Text>
              {index < 4 ? <Text style={styles.arrow}>›</Text> : null}
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  loading: { flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, paddingHorizontal: 22, paddingTop: 36, gap: 36 },
  eyebrow: { color: theme.colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 2.1 },
  logo: { color: theme.colors.text, fontSize: 56, fontWeight: '900', letterSpacing: 2, marginTop: 4 },
  tagline: { color: theme.colors.textMuted, fontSize: 18, marginTop: 2 },
  devNote: { color: theme.colors.accent, fontSize: 12, marginTop: 10, fontWeight: '700' },
  card: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.lg, padding: 22, gap: 12 },
  cardTitle: { color: theme.colors.text, fontSize: 23, fontWeight: '800' },
  cardText: { color: theme.colors.textMuted, fontSize: 15, lineHeight: 22 },
  primaryButton: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  flowRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  flowItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flowDot: { width: 7, height: 7, borderRadius: 99, backgroundColor: theme.colors.accent },
  flowText: { color: theme.colors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  arrow: { color: theme.colors.border, fontSize: 18, marginHorizontal: 1 },
});
