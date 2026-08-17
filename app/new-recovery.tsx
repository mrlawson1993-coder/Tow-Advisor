import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScenePhotoPicker } from '../src/components/ScenePhotoPicker';
import { saveRecoveryDraft } from '../src/services/recoveryJobs';
import { theme } from '../src/theme';
import type { RecoveryJobDraft, ScenePhotoDraft } from '../src/types';

const initialDraft: RecoveryJobDraft = {
  dispatchNumber: '',
  callType: '',
  requestedBy: '',
  location: '',
  vehicleYear: '',
  vehicleMake: '',
  vehicleModel: '',
  vehicleColor: '',
  vin: '',
  plate: '',
  operatorNotes: '',
};

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
}: FieldProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#607487"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[styles.input, multiline && styles.multiline]}
      />
    </View>
  );
}

export default function NewRecoveryScreen() {
  const [draft, setDraft] = useState(initialDraft);
  const [photos, setPhotos] = useState<ScenePhotoDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const setField = (field: keyof RecoveryJobDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const vehicleSummary = useMemo(() => {
    const parts = [draft.vehicleYear, draft.vehicleMake, draft.vehicleModel].filter(Boolean);
    return parts.length ? parts.join(' ') : 'Vehicle not entered yet';
  }, [draft.vehicleYear, draft.vehicleMake, draft.vehicleModel]);

  const saveDraft = async () => {
    if (!draft.location.trim() && !draft.operatorNotes.trim()) {
      Alert.alert('Add a little more information', 'Enter a location or operator notes before saving this recovery.');
      return;
    }

    try {
      setSaving(true);
      const result = await saveRecoveryDraft(draft, photos);
      Alert.alert(
        'Recovery saved',
        `${vehicleSummary}\n\nJob ID: ${result.jobId.slice(0, 8)}…\nScene photos uploaded: ${result.uploadedPhotos}`
      );
      setDraft(initialDraft);
      setPhotos([]);
    } catch (error: any) {
      Alert.alert('Could not save recovery', error.message ?? 'An unexpected error occurred.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text style={styles.kicker}>STEP 1 • CAPTURE THE CALL</Text>
          <Text style={styles.title}>New Recovery</Text>
          <Text style={styles.subtitle}>
            Get the facts down quickly. TOVA can turn rough field information into professional documentation later.
          </Text>
        </View>

        <Section title="Dispatch">
          <Field
            label="Dispatch / Job Number"
            value={draft.dispatchNumber}
            onChangeText={(v) => setField('dispatchNumber', v)}
            placeholder="Example: 26-0817-014"
            autoCapitalize="characters"
          />
          <Field
            label="Call Type"
            value={draft.callType}
            onChangeText={(v) => setField('callType', v)}
            placeholder="Police tow, rollover, winch-out..."
          />
          <Field
            label="Requested By"
            value={draft.requestedBy}
            onChangeText={(v) => setField('requestedBy', v)}
            placeholder="Agency, customer, insurance company..."
          />
          <Field
            label="Location"
            value={draft.location}
            onChangeText={(v) => setField('location', v)}
            placeholder="Roadway, intersection, property..."
          />
        </Section>

        <Section title="Vehicle">
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Field
                label="Year"
                value={draft.vehicleYear}
                onChangeText={(v) => setField('vehicleYear', v)}
                placeholder="2021"
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.col}>
              <Field
                label="Color"
                value={draft.vehicleColor}
                onChangeText={(v) => setField('vehicleColor', v)}
                placeholder="White"
              />
            </View>
          </View>
          <Field
            label="Make"
            value={draft.vehicleMake}
            onChangeText={(v) => setField('vehicleMake', v)}
            placeholder="Kia"
          />
          <Field
            label="Model"
            value={draft.vehicleModel}
            onChangeText={(v) => setField('vehicleModel', v)}
            placeholder="Optima"
          />
          <Field
            label="VIN"
            value={draft.vin}
            onChangeText={(v) => setField('vin', v)}
            placeholder="17-character VIN"
            autoCapitalize="characters"
          />
          <Field
            label="Plate"
            value={draft.plate}
            onChangeText={(v) => setField('plate', v)}
            placeholder="License plate"
            autoCapitalize="characters"
          />
        </Section>

        <Section title="Scene Notes">
          <Field
            label="Operator Notes"
            value={draft.operatorNotes}
            onChangeText={(v) => setField('operatorNotes', v)}
            placeholder="Example: Vehicle on passenger side off roadway. PD requested removal. Medium-duty wrecker and carrier used."
            multiline
          />

          <ScenePhotoPicker photos={photos} onChange={setPhotos} />
        </Section>

        <View style={styles.aiCard}>
          <Text style={styles.aiLabel}>TOVA AI • COMING NEXT</Text>
          <Text style={styles.aiTitle}>Analyze this recovery</Text>
          <Text style={styles.aiText}>
The job and scene media are now wired for storage. The next build connects this record to TOVA's AI scene assessment, report drafts, and billing support.
          </Text>
        </View>

        <TouchableOpacity disabled={saving} activeOpacity={0.85} style={[styles.saveButton, saving && { opacity: 0.65 }]} onPress={saveDraft}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>Save Recovery + Photos</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: 20, paddingBottom: 48, gap: 16 },
  intro: { marginBottom: 4 },
  kicker: { color: theme.colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: theme.colors.text, fontSize: 34, fontWeight: '900', marginTop: 4 },
  subtitle: { color: theme.colors.textMuted, fontSize: 15, lineHeight: 22, marginTop: 6 },
  section: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: 16,
    gap: 13,
  },
  sectionTitle: { color: theme.colors.text, fontSize: 18, fontWeight: '800', marginBottom: 1 },
  fieldWrap: { gap: 6 },
  label: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '700' },
  input: {
    minHeight: 48,
    backgroundColor: theme.colors.surfaceAlt,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    color: theme.colors.text,
    paddingHorizontal: 13,
    fontSize: 15,
  },
  multiline: { minHeight: 128, paddingTop: 13, paddingBottom: 13 },
  twoCol: { flexDirection: 'row', gap: 12 },
  col: { flex: 1 },
  photoButton: {
    borderColor: theme.colors.primary,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  photoButtonText: { color: theme.colors.primary, fontSize: 15, fontWeight: '800' },
  aiCard: {
    backgroundColor: '#0A2030',
    borderColor: '#164E70',
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: 17,
  },
  aiLabel: { color: theme.colors.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.25 },
  aiTitle: { color: theme.colors.text, fontSize: 19, fontWeight: '900', marginTop: 6 },
  aiText: { color: theme.colors.textMuted, fontSize: 14, lineHeight: 21, marginTop: 6 },
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 2,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
});
