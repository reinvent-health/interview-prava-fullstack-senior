import type { Clinician, Note, NoteInput, Patient, PatientInput } from "./types.js";

type Store = {
  clinicians: Clinician[];
  patients: Patient[];
  notes: Note[];
};

export const globalStore: Store = {
  clinicians: [],
  patients: [],
  notes: [],
};

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
}

function timestamp(): string {
  return new Date().toISOString();
}

export function sortByUpdatedAtDesc<T extends { updatedAt: string }>(items: T[]): T[] {
  return [...items].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function resetStore(): void {
  globalStore.clinicians = [];
  globalStore.patients = [];
  globalStore.notes = [];
}

export function getClinicianById(id: number): Clinician | undefined {
  return globalStore.clinicians.find((clinician) => clinician.id === id);
}

export function getPatientById(id: number): Patient | undefined {
  return globalStore.patients.find((patient) => patient.id === id);
}

export function getNoteById(id: number): Note | undefined {
  return globalStore.notes.find((note) => note.id === id);
}

export function createPatient(input: PatientInput): Patient {
  const now = timestamp();
  const patient: Patient = {
    id: nextId(globalStore.patients),
    name: input.name,
    createdAt: now,
    updatedAt: now,
  };

  globalStore.patients.push(patient);
  return patient;
}

export function updatePatient(id: number, input: PatientInput): Patient | undefined {
  const patient = getPatientById(id);

  if (!patient) {
    return undefined;
  }

  patient.name = input.name;
  patient.updatedAt = timestamp();
  return patient;
}

export function deletePatient(id: number): boolean {
  const patientIndex = globalStore.patients.findIndex((patient) => patient.id === id);

  if (patientIndex === -1) {
    return false;
  }

  globalStore.patients.splice(patientIndex, 1);
  globalStore.notes = globalStore.notes.filter((note) => note.patientId !== id);
  return true;
}

export function createNote(input: NoteInput): Note {
  const now = timestamp();
  const note: Note = {
    id: nextId(globalStore.notes),
    patientId: input.patientId,
    clinicianId: input.clinicianId,
    content: input.content,
    createdAt: now,
    updatedAt: now,
  };

  globalStore.notes.push(note);

  const patient = getPatientById(input.patientId);
  if (patient) {
    patient.updatedAt = now;
  }

  return note;
}

export function updateNote(id: number, content: string): Note | undefined {
  const note = getNoteById(id);

  if (!note) {
    return undefined;
  }

  note.content = content;
  note.updatedAt = timestamp();

  const patient = getPatientById(note.patientId);
  if (patient) {
    patient.updatedAt = note.updatedAt;
  }

  return note;
}

export function deleteNote(id: number): boolean {
  const noteIndex = globalStore.notes.findIndex((note) => note.id === id);

  if (noteIndex === -1) {
    return false;
  }

  const [removedNote] = globalStore.notes.splice(noteIndex, 1);
  const patient = getPatientById(removedNote.patientId);
  if (patient) {
    patient.updatedAt = timestamp();
  }

  return true;
}
