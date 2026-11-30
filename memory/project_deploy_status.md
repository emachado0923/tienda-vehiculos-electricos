---
name: Estado del despliegue en DigitalOcean
description: Estado actual del deploy de la tienda en DigitalOcean — producción estable
type: project
---

Tienda en producción en https://emc-positive.com. Todos los pendientes del deploy inicial completados.

**Why:** Migración de Google Cloud Run a DigitalOcean Droplet (IP: 161.35.98.209).

## Stack en producción
- App: `tienda-emc:latest` en Docker, puerto 8080
- DB: MySQL 8 en Docker, migraciones aplicadas, seed deshabilitado (RUN_SEED=false)
- Nginx: reverse proxy con SSL (Let's Encrypt, expira 2027-01-29), bind mount `/etc/letsencrypt` del host
- Runner GitHub Actions: self-hosted en `/opt/actions-runner/` (usuario: emerson)
- Directorio app: `/opt/tienda-emc/`

## Acceso a la base de datos (DBeaver)
- Conexión via SSH tunnel: host `161.35.98.219`, user `emerson`, llave privada `~/.ssh/id_rsa`
- MySQL: host `127.0.0.1`, port `3306`, database `tienda`, user `tienda`
- Parámetros driver: `allowPublicKeyRetrieval=true`, `useSSL=false`

## Pipeline CI/CD
- Cada push a `main` → build en el droplet → deploy automático (~2m35s)
- Runner registrado como servicio systemd en el droplet

## No hay pendientes activos
