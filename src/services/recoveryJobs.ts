import type { ScenePhotoDraft, RecoveryJobDraft } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type SaveRecoveryResult = {
  jobId: string;
  uploadedPhotos: number;
};

async function requireIdentity() {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.');
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('Sign in before saving a recovery.');

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, company_id')
    .eq('id', authData.user.id)
    .single();

  if (profileError) throw profileError;
  if (!profile.company_id) throw new Error('Your TOVA account is not connected to a company yet.');

  return { userId: authData.user.id, companyId: profile.company_id as string };
}

function clean(value: string) {
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function fileExtension(photo: ScenePhotoDraft) {
  const fromName = photo.fileName?.split('.').pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]+$/.test(fromName)) return fromName;
  const fromUri = photo.uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (fromUri && /^[a-z0-9]+$/.test(fromUri)) return fromUri;
  if (photo.mimeType === 'image/png') return 'png';
  if (photo.mimeType === 'image/heic') return 'heic';
  return 'jpg';
}

export async function saveRecoveryDraft(draft: RecoveryJobDraft, photos: ScenePhotoDraft[]): Promise<SaveRecoveryResult> {
  const { userId, companyId } = await requireIdentity();

  const { data: job, error: jobError } = await supabase
    .from('recovery_jobs')
    .insert({
      company_id: companyId,
      created_by: userId,
      status: 'draft',
      dispatch_number: clean(draft.dispatchNumber),
      call_type: clean(draft.callType),
      requested_by: clean(draft.requestedBy),
      incident_date: new Date().toISOString(),
      location: clean(draft.location),
      vehicle_year: clean(draft.vehicleYear),
      vehicle_make: clean(draft.vehicleMake),
      vehicle_model: clean(draft.vehicleModel),
      vehicle_color: clean(draft.vehicleColor),
      vin: clean(draft.vin),
      plate: clean(draft.plate),
      operator_notes: clean(draft.operatorNotes),
    })
    .select('id')
    .single();

  if (jobError) throw jobError;

  let uploadedPhotos = 0;
  try {
    for (let index = 0; index < photos.length; index += 1) {
      const photo = photos[index];
      const arrayBuffer = await fetch(photo.uri).then((response) => response.arrayBuffer());
      const ext = fileExtension(photo);
      const objectPath = `${companyId}/${job.id}/${Date.now()}-${index + 1}.${ext}`;

      const { data: stored, error: uploadError } = await supabase.storage
        .from('recovery-media')
        .upload(objectPath, arrayBuffer, {
          contentType: photo.mimeType ?? 'image/jpeg',
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: photoRowError } = await supabase.from('job_photos').insert({
        job_id: job.id,
        image_path: stored.path,
        photo_type: 'scene',
      });

      if (photoRowError) throw photoRowError;
      uploadedPhotos += 1;
    }

    return { jobId: job.id, uploadedPhotos };
  } catch (error) {
    // Keep the job row so the operator does not lose the call details. The UI can retry media upload later.
    throw error;
  }
}
