import { Router } from "express";
import { z } from "zod";
import { validate } from "./middleware/validate.js";
import { ACTIVE_CLINICIAN_ID } from "./seed.js";
import {
  createNote,
  createPatient,
  deleteNote,
  deletePatient,
  getClinicianById,
  getPatientById,
  getNoteById,
  globalStore,
  sortByUpdatedAtDesc,
  updateNote,
  updatePatient,
} from "./store.js";

const patientBodySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120, "Name is too long"),
});

const noteBodySchema = z.object({
  patientId: z.number().int().positive(),
  content: z.string().trim().min(1, "Content is required").max(4000, "Content is too long"),
});

const noteUpdateBodySchema = z.object({
  content: z.string().trim().min(1, "Content is required").max(4000, "Content is too long"),
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export function createRouter() {
  const router = Router();

  router.get("/clinicians", (req, res) => {
    res.json(globalStore.clinicians);
  });

  router.get("/patients", (req, res) => {
    res.json(sortByUpdatedAtDesc(globalStore.patients));
  });

  router.post("/patients", validate({ body: patientBodySchema }), (req, res) => {
    const body = patientBodySchema.parse(req.body);
    const patient = createPatient(body);
    res.status(201).json(patient);
  });

  router.patch("/patients/:id", validate({ params: idParamSchema, body: patientBodySchema }), (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const body = patientBodySchema.parse(req.body);
    const patient = updatePatient(id, body);

    if (!patient) {
      res.status(404).json({ error: "Patient not found" });
      return;
    }

    res.json(patient);
  });

  router.delete("/patients/:id", validate({ params: idParamSchema }), (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const deleted = deletePatient(id);

    if (!deleted) {
      res.status(404).json({ error: "Patient not found" });
      return;
    }

    res.status(204).send();
  });

  router.get("/notes", (req, res) => {
    res.json(sortByUpdatedAtDesc(globalStore.notes));
  });

  router.post("/notes", validate({ body: noteBodySchema }), (req, res) => {
    const body = noteBodySchema.parse(req.body);
    const patient = getPatientById(body.patientId);

    if (!patient) {
      res.status(404).json({ error: "Patient not found" });
      return;
    }

    const clinician = getClinicianById(ACTIVE_CLINICIAN_ID);

    if (!clinician) {
      res.status(500).json({ error: "Active clinician not found" });
      return;
    }

    const note = createNote({
      patientId: patient.id,
      clinicianId: clinician.id,
      content: body.content,
    });

    res.status(201).json(note);
  });

  router.patch("/notes/:id", validate({ params: idParamSchema, body: noteUpdateBodySchema }), (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const body = noteUpdateBodySchema.parse(req.body);
    const note = updateNote(id, body.content);

    if (!note) {
      res.status(404).json({ error: "Note not found" });
      return;
    }

    res.json(note);
  });

  router.delete("/notes/:id", validate({ params: idParamSchema }), (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const note = getNoteById(id);

    if (!note) {
      res.status(404).json({ error: "Note not found" });
      return;
    }

    deleteNote(note.id);
    res.status(204).send();
  });

  return router;
}
