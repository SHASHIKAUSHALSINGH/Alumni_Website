# Dual-Campus Polytechnic Alumni Management Platform

## Overview

Centralized Alumni Management Platform serving:
1. **Savitri Bai Phule Government Polytechnic, Azamgarh** (`sbp-azamgarh`, est. 1963)
2. **Government Polytechnic Bhilihili, Azamgarh** (`gp-bhilihili`, est. 2010)

Built to scale to additional institutions without major architectural rewrites while preserving all existing alumni records, visual UI design, and API backward compatibility.

## Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Vitest + Testing Library
- **Backend:** Node.js, Express 5, MongoDB + Mongoose, Joi, JWT, Cloudinary, Jest + Supertest + `mongodb-memory-server`

## Canonical Specification

- [alumni-frontend/plan.md](../alumni-frontend/plan.md) — 22-phase engineering specification (Phase 0 through Phase 21)

## Core Constraints

- Preserve existing UI design (no unsolicited visual redesign).
- Preserve all existing alumni database records; migrations must default to `--dry-run` and never auto-assign ambiguous records to an institution.
- Enforce privacy rules and input/query validation on the backend.
- Run automated tests strictly against an isolated in-memory MongoDB (`mongodb-memory-server`), never against live `MONGODB_URI`.
