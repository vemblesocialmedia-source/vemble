# Vemble VPS Deploy (<2 hours once VPS + domain approved)
1. Ubuntu VPS (4 vCPU/8GB recommended), point domain A record to VPS IP.
2. Firewall: allow 22, 80, 443 only (`ufw allow OpenSSH; ufw allow 80,443/tcp; ufw enable`).
3. Install Docker + Compose plugin (official Docker apt repo).
4. Clone fork: `git clone https://github.com/vemblesocialmedia-source/vemble.git && cd vemble/deploy`
5. `cp .env.prod.example .env` and fill every value (random secrets, domain, R2, Resend, OAuth, AI). Never commit .env.
6. `docker compose -f docker-compose.prod.yml up -d --build`, watch `docker compose ps` until healthy (first boot minutes).
7. Open https://DOMAIN, register owner, connect test channel, schedule test post.
8. Nightly backup cron: `docker compose exec -T postiz-postgres pg_dump -U postizuser postiz-db-local | gzip > backup-$(date +%F).sql.gz` then upload to R2; test restore monthly.
9. Rollback: keep previous image tag, `docker compose up -d` with prior tag; DB restore from backup if migration issue.
Estimated time: <2 hours including DNS propagation.
