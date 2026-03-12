import type { Clinician, Note, Patient } from "../types";

type FetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

type PatientPayload = {
  name: string;
};

type NotePayload = {
  patientId: number;
  content: string;
};

type NoteUpdatePayload = {
  content: string;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const raw = await response.text();
  const data = raw ? (JSON.parse(raw) as unknown) : undefined;

  if (!response.ok) {
    const message =
      typeof data === "object" && data && "error" in data && typeof data.error === "string"
        ? data.error
        : `Request failed with status ${response.status}`;

    throw new ApiError(response.status, message);
  }

  return data as T;
}

export const api = {
  getClinicians: () => request<Clinician[]>("/api/clinicians"),
  getPatients: () => request<Patient[]>("/api/patients"),
  createPatient: (payload: PatientPayload) =>
    request<Patient>("/api/patients", {
      method: "POST",
      body: payload,
    }),
  updatePatient: (patientId: number, payload: PatientPayload) =>
    request<Patient>(`/api/patients/${patientId}`, {
      method: "PATCH",
      body: payload,
    }),
  deletePatient: (patientId: number) =>
    request<void>(`/api/patients/${patientId}`, {
      method: "DELETE",
    }),
  getNotes: () => request<Note[]>("/api/notes"),
  createNote: (payload: NotePayload) =>
    request<Note>("/api/notes", {
      method: "POST",
      body: payload,
    }),
  updateNote: (noteId: number, payload: NoteUpdatePayload) =>
    request<Note>(`/api/notes/${noteId}`, {
      method: "PATCH",
      body: payload,
    }),
  deleteNote: (noteId: number) =>
    request<void>(`/api/notes/${noteId}`, {
      method: "DELETE",
    }),
};
