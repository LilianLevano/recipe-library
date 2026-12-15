-- Runs once, on the very first start of the PostgreSQL container (empty volume).
-- The "recipes" database is created automatically via POSTGRES_DB in docker-compose.
CREATE DATABASE gateway;
CREATE DATABASE pdf;