export type Clinician = {
  id: number;
  name: string;
};

export type Patient = {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type Note = {
  id: number;
  patientId: number;
  clinicianId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type PatientInput = {
  name: string;
};

export type NoteInput = {
  patientId: number;
  clinicianId: number;
  content: string;
};
