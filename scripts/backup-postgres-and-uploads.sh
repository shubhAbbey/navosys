#!/usr/bin/env bash
set -euo pipefail

# Backup PostgreSQL database and Strapi media uploads for NAVOSYS.
# Usage: BACKUP_DIR=/var/backups/navosys RETENTION_DAYS=14 ./scripts/backup-postgres-and-uploads.sh

COMPOSE_FILE="${COMPOSE_FILE:-infrastructure/docker/docker-compose.prod.yml}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
DATABASE_NAME="${DATABASE_NAME:-navosys_cms}"
DATABASE_USERNAME="${DATABASE_USERNAME:-navosys_user}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET_DIR="${BACKUP_DIR}/${TIMESTAMP}"

mkdir -p "${TARGET_DIR}"

echo "[navosys-backup] Dumping PostgreSQL database '${DATABASE_NAME}'..."
docker compose -f "${COMPOSE_FILE}" exec -T postgres \
  pg_dump -U "${DATABASE_USERNAME}" -d "${DATABASE_NAME}" \
  --format=custom --no-owner --no-privileges \
  > "${TARGET_DIR}/postgres_${DATABASE_NAME}.dump"

echo "[navosys-backup] Archiving Strapi uploads directory..."
docker compose -f "${COMPOSE_FILE}" exec -T cms \
  tar -czf - -C /app/public uploads \
  > "${TARGET_DIR}/cms_uploads.tar.gz"

echo "[navosys-backup] Generating SHA-256 checksums..."
(
  cd "${TARGET_DIR}"
  sha256sum "postgres_${DATABASE_NAME}.dump" "cms_uploads.tar.gz" > SHA256SUMS
)

if [[ "${RETENTION_DAYS}" =~ ^[0-9]+$ ]] && [[ "${RETENTION_DAYS}" -gt 0 ]]; then
  echo "[navosys-backup] Pruning backups older than ${RETENTION_DAYS} days..."
  find "${BACKUP_DIR}" -mindepth 1 -maxdepth 1 -type d -mtime "+${RETENTION_DAYS}" -exec rm -rf {} +
fi

echo "[navosys-backup] Completed backup at ${TARGET_DIR}"
