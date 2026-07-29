-- Migration 001: Initial Schema
-- Run: psql $DATABASE_URL -f server/migrations/001_initial_schema.sql
-- This file is identical to src/models/schema.sql for the initial setup.

\i ../src/models/schema.sql
