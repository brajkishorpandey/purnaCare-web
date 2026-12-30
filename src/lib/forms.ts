export type FormField = {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: string;
  required: boolean;
  placeholder?: string | null;
  helpText?: string | null;
  options?: Array<{ value: string; label: string }> | null;
  minValue?: number | null;
  maxValue?: number | null;
  maxLength?: number | null;
  collectAt: string;
};

export type FormCategory = {
  id: string;
  code: string;
  label: string;
  description?: string | null;
  fields: FormField[];
};

export type RoleForm = {
  role: string;
  categories: FormCategory[];
};

export type ProfileValues = Record<string, unknown>;

export const ROLE_OPTIONS = [
  ['PATIENT', 'Patient'],
  ['HOSPITAL', 'Hospital'],
  ['DOCTOR', 'Doctor'],
  ['NURSE', 'Nurse'],
  ['CAREGIVER', 'Caregiver'],
  ['PHYSIOTHERAPIST', 'Physiotherapist'],
  ['MEDICAL_TOURISM_FACILITATOR', 'Medical Tourism Facilitator'],
  ['TRAVEL_AGENCY', 'Travel Agency'],
  ['HOTEL', 'Hotel / Accommodation Provider'],
  ['AMBULANCE', 'Ambulance / Transportation Provider'],
  ['VOLUNTEER', 'Volunteer'],
] as const;
