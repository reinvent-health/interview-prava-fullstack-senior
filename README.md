# Patient Notes — Full-Stack Coding Exercise

**Time limit: 1 hour**

## Context

Clinicians need a simple way to create and manage patient notes for clinical visits. Each note is associated with a patient and contains a short clinical summary.

Your task is to implement the required backend API endpoints and build a minimal, functional frontend that allows clinicians to view and manage patients and their notes.

## Expectations

This exercise is intentionally time-boxed, so focus on delivering a clean, maintainable solution rather than a fully featured application.

Write code as if it were part of a production codebase:
- Prioritize readability and maintainability.
- Organize the code in a way that supports future development and collaboration.
- Follow consistent patterns and make reasonable architectural decisions.
- Feel free to document assumptions or trade-offs if you choose not to implement something.

## Quick Start

```bash
pnpm install
pnpm dev        # Starts the server (port 3001) and client (port 5173)
pnpm test       # Runs the API acceptance tests
```

## What's Already Provided

- Project structure using pnpm workspaces (server + client)
- In-memory data store (`server/src/store.ts`)
- Seed function (`server/src/seed.ts`)
- Express app factory (`server/src/app.ts`)
- Validation middleware (`server/src/middleware/validate.ts`)
- React application shell with React Router

## What You Need to Implement

### Server

Implement the API endpoints required by the frontend to display and manage patients and their notes.

### Client

Build a minimal but functional interface that allows a clinician to:
- View patients
- View a patient's notes
- Create, edit, and delete notes
