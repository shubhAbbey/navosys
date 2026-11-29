#!/usr/bin/env bash
set -euo pipefail

# Restore PostgreSQL database and Strapi media uploads from a backup directory.
# Usage: ./scripts/restore-postgres-and-uploads.sh ./backups/20261129T100000Z

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup-directory>" >&2
  exit 1
fi

BACKUP_PATH="$1"
COMPOSE_FILE="${COMPOSE_FILE:-infrastructure/docker/docker-compose.prod.yml}"
DATABASE_NAME="${DATABASE_NAME:-navosys_cms}"
DATABASE_USERNAME="${DATABASE_USERNAME:-navosys_user}"
DUMP_FILE="${BACKUP_PATH}/postgres_${DATABASE_NAME}.dump"
UPLOADS_ARCHIVE="${BACKUP_PATH}/cms_uploads.tar.gz"

if [[ ! -f "${DUMP_FILE}" ]] || [[ ! -f "${UPLOADS_ARCHIVE}" ]]; then
  echo "[navosys-restore] Missing dump or uploads archive in ${BACKUP_PATH}" >&2
  exit 1
fi

if [[ -f "${BACKUP_PATH}/SHA256SUMS" ]]; then
  echo "[navosys-restore] Verifying backup integrity..."
  (cd "${BACKUP_PATH}" && sha256sum -c SHA256SUMS)
fi

echo "[navosys-restore] Stopping web and cms write traffic before restore..."
docker compose -f "${COMPOSE_FILE}" stop web cms

echo "[navosys-restore] Restoring PostgreSQL database '${DATABASE_NAME}'..."
cat "${DUMP_FILE}" | docker compose -f "${COMPOSE_FILE}" exec -T postgres \
  pg_restore -U "${DATABASE_USERNAME}" -d "${DATABASE_NAME}" \
  --clean --if-exists --no-owner --no-privileges

echo "[navosys-restore] Starting cms and restoring uploads archive..."
docker compose -f "${COMPOSE_FILE}" up -d cms
cat "${UPLOADS_ARCHIVE}" | docker compose -f "${COMPOSE_FILE}" exec -T cms \
  tar -xzf - -C /app/public

echo "[navosys-restore] Restarting web and nginx..."
docker compose -f "${COMPOSE_FILE}" up -d --wait web nginx

echo "[navosys-restore] Restore completed cleanly from ${BACKUP_PATH}"
