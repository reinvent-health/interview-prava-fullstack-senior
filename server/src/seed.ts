import { globalStore } from "./store.js";
import type { Clinician, Note, Patient } from "./types.js";

export const ACTIVE_CLINICIAN_ID = 1;

export function seed(): void {
  const clinicians: Clinician[] = [
    { id: 1, name: "Dr. Mara Smith" },
    { id: 2, name: "Dr. Theo Johnson" },
  ];

  const patients: Patient[] = [
    {
      id: 1,
      name: "John Doe",
      createdAt: "2026-03-01T09:00:00.000Z",
      updatedAt: "2026-03-01T09:15:00.000Z",
    },
    {
      id: 2,
      name: "Jane Doe",
      createdAt: "2026-03-02T10:00:00.000Z",
      updatedAt: "2026-03-02T10:30:00.000Z",
    },
  ];

  const notes: Note[] = [
    {
      id: 1,
      patientId: 1,
      clinicianId: 1,
      content: "Patient is recovering well and can continue light daily activity.",
      createdAt: "2026-03-01T09:05:00.000Z",
      updatedAt: "2026-03-01T09:10:00.000Z",
    },
    {
      id: 2,
      patientId: 2,
      clinicianId: 2,
      content: "Patient needs to schedule a follow-up and review medication adherence.",
      createdAt: "2026-03-02T10:05:00.000Z",
      updatedAt: "2026-03-02T10:20:00.000Z",
    },
  ];

  globalStore.clinicians = clinicians;
  globalStore.patients = patients;
  globalStore.notes = notes;
}
