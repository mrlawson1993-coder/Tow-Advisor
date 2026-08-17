export type RecoveryJobDraft = {
  dispatchNumber: string;
  callType: string;
  requestedBy: string;
  location: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  vin: string;
  plate: string;
  operatorNotes: string;
};

export type ScenePhotoDraft = {
  id: string;
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  width?: number;
  height?: number;
};
