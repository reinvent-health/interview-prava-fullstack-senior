import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { globalStore } from "../src/store.js";

describe("patient workspace API", () => {
  const app = createApp();

  it("returns patients sorted by updatedAt descending", async () => {
    const response = await request(app).get("/api/patients");

    expect(response.status).toBe(200);
    expect(response.body.map((patient: { id: number }) => patient.id)).toEqual([2, 1]);
  });

  it("creates a patient with timestamps", async () => {
    const response = await request(app).post("/api/patients").send({ name: "Mila Hart" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 3,
      name: "Mila Hart",
    });
    expect(response.body.createdAt).toEqual(response.body.updatedAt);
  });

  it("updates an existing patient", async () => {
    const previousUpdatedAt = globalStore.patients.find((patient) => patient.id === 1)?.updatedAt ?? "";

    const response = await request(app).patch("/api/patients/1").send({ name: "John Doe Jr." });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("John Doe Jr.");
    expect(response.body.updatedAt > previousUpdatedAt).toBe(true);
  });

  it("rejects invalid patient payloads", async () => {
    const response = await request(app).post("/api/patients").send({ name: " " });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation error");
  });

  it("returns 404 when updating a missing patient", async () => {
    const response = await request(app).patch("/api/patients/999").send({ name: "Nobody" });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Patient not found");
  });

  it("returns 404 when deleting a missing patient", async () => {
    const response = await request(app).delete("/api/patients/999");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Patient not found");
  });

  it("rejects invalid patient id params", async () => {
    const response = await request(app).patch("/api/patients/not-a-number").send({ name: "Nobody" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation error");
  });

  it("deletes a patient and cascades its notes", async () => {
    const response = await request(app).delete("/api/patients/1");

    expect(response.status).toBe(204);
    expect(globalStore.patients.some((patient) => patient.id === 1)).toBe(false);
    expect(globalStore.notes.some((note) => note.patientId === 1)).toBe(false);
  });

  it("returns notes sorted by updatedAt descending", async () => {
    const response = await request(app).get("/api/notes");

    expect(response.status).toBe(200);
    expect(response.body.map((note: { id: number }) => note.id)).toEqual([2, 1]);
  });

  it("creates a note for an existing patient using the fixed clinician", async () => {
    const response = await request(app)
      .post("/api/notes")
      .send({ patientId: 1, content: "Follow-up call booked for next Thursday." });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 3,
      patientId: 1,
      clinicianId: 1,
      content: "Follow-up call booked for next Thursday.",
    });
    expect(response.body.createdAt).toEqual(response.body.updatedAt);
  });

  it("rejects invalid note payloads", async () => {
    const response = await request(app).post("/api/notes").send({ patientId: 1, content: " " });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation error");
  });

  it("returns 404 when creating a note for a missing patient", async () => {
    const response = await request(app)
      .post("/api/notes")
      .send({ patientId: 999, content: "This should fail." });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Patient not found");
  });

  it("updates an existing note and refreshes its timestamp", async () => {
    const previousUpdatedAt = globalStore.notes.find((note) => note.id === 1)?.updatedAt ?? "";

    const response = await request(app).patch("/api/notes/1").send({ content: "Updated clinical note." });

    expect(response.status).toBe(200);
    expect(response.body.content).toBe("Updated clinical note.");
    expect(response.body.updatedAt > previousUpdatedAt).toBe(true);
  });

  it("returns 404 when updating a missing note", async () => {
    const response = await request(app).patch("/api/notes/999").send({ content: "Missing note." });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Note not found");
  });

  it("deletes an existing note", async () => {
    const response = await request(app).delete("/api/notes/1");

    expect(response.status).toBe(204);
    expect(globalStore.notes.some((note) => note.id === 1)).toBe(false);
  });

  it("returns 404 when deleting a missing note", async () => {
    const response = await request(app).delete("/api/notes/999");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Note not found");
  });

  it("rejects invalid note id params", async () => {
    const response = await request(app).patch("/api/notes/not-a-number").send({ content: "Missing note." });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation error");
  });
});
