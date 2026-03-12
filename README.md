# Patient Notes — Full-Stack Coding Exercise

**Time limit: 1 hour**

## Context

Clinicians need to create and manage patient notes for visits. 

A note is a short clinical entry linked to a patient.

Your task is to implement the API route handlers and build a minimal but functional UI.

## Quick Start

```bash
pnpm install
pnpm dev        # starts server (port 3001) + client (port 5173)
pnpm test       # runs API acceptance tests
```

## What's Already Provided

- Project structure with pnpm workspaces (server + client)
- In-memory data store (`server/src/store.ts`)
- Seed function (`server/src/seed.ts`)
- Express app factory (`server/src/app.ts`)
- Validation middleware (`server/src/middleware/validate.ts`)
- React app shell with React Router

## What You Need to Implement

### Server

Expose entities that will allow the display in the frontend

### Client (UI pages and components)

Build a minimal but working UI allowing a clinician to manage its patients with their notes
