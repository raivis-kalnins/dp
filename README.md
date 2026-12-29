# DigitalPulse

Multilingual DigitalPulse agency website and LPCMS-based content management system.

## Website

- Responsive homepage with an eight-slide hero, portfolio, WooCommerce demonstrations, AI and service sections, customer reviews and contact map.
- Desktop mega menus, mobile navigation, grouped content pages and a searchable section directory.
- Portfolio and app listings, pricing, FAQ, blog and 33 localized market pages.
- English, Latvian and 12 other site languages. The newer homepage preview sections include English and Latvian content; other languages fall back to English until translated.
- SEO-friendly routes, sitemap, metadata, structured data and a separate lightweight public application bundle.

## Content management

The admin interface supports inline editing, media, translations, section settings, portfolio and customer reviews. The homepage store, AI and service content is stored in `homeOverview`; manage its lists and demonstrations under **Content → Homepage preview sections**. The LPCMS hero slide text, link, visibility and image are editable under **Content**.

LPCMS hybrid storage keeps existing content and settings in JSON while new blog and commerce documents use private SQLite when PDO_SQLITE is available. The **Database manager** requires a freshly verified Super Admin session and a separate root password. It provides document editing, integrity checks, backups and exports. The headless GraphQL API supports filtering, pagination and localized documents.

Manual customer reviews are published separately from the optional Google feed. Google reviews require administrator approval and server-side API configuration. See the [website documentation](public_html/README.md) for details.

## Local development: Windows 11, WSL 2 and Docker

Enable WSL integration in Docker Desktop, then run in the project directory:

```bash
cp .env.example .env
mkdir -m 700 .lpcms-private
cp docker/cms-config.example.php .lpcms-private/cms-config.php
chmod 600 .lpcms-private/cms-config.php
# Fill in a random secret, administrator password and email in cms-config.php.
docker compose --profile local up -d --build --wait
```

The site is available at [http://localhost:8080](http://localhost:8080/) and Mailpit at [http://localhost:8025](http://localhost:8025/). The webroot is bind-mounted from `public_html/`; CMS edits and uploads persist there. The project-root `.env` is outside the webroot and must not be committed. See [local setup and reverse-proxy options](public_html/README.md#local-development-on-windows-11-with-wsl-2-and-docker-desktop).

For local HTTPS without a port in the URL, use the shared reverse proxy and the `docker-compose.proxy-https.yml` override; see [local HTTPS setup](public_html/README.md#local-development-on-windows-11-with-wsl-2-and-docker-desktop). Import only your own development CA into the development machine's user trust store, and keep its private key secret. The database manager requires HTTPS except for direct loopback requests.

## cPanel deployment

Use `public_html/` as the domain document root. Docker is not required on cPanel. Create `.lpcms-config.php` in the parent directory of `public_html` with the format in [the configuration example](docker/cms-config.example.php), fill all values with new credentials, and restrict it to the site owner. The signing secret must contain at least 32 characters of securely generated randomness; `openssl rand -hex 32` is one way to generate it. Previous credentials appeared in Git history and must be rotated. The site returns HTTP 503 when this private configuration is missing or invalid.

Set `LPCMS_STORAGE_DIR` to a writable private directory outside the webroot and enable PDO_SQLITE for hybrid storage. Back up `data.json` and the matching complete private directory together while writes are stopped; alternatively use the database manager's logical backup. Back up uploaded media and the security configuration too. Never overwrite newer production CMS data; keep credentials and backups outside the public webroot. See [storage and backups](public_html/README.md#storage-and-backups) and [cPanel setup](public_html/CPANEL-SETUP.txt).

## Tests

Run the focused checks from `public_html/`:

```bash
node tests/navigation-smoke.cjs
node tests/home-overview-smoke.cjs
node tests/google-reviews-smoke.cjs
php tests/customer-reviews-smoke.php
node tests/storage-ui-smoke.cjs
php tests/storage.php
php tests/graphql.php
php tests/admin-storage.php
```

The storage tests require PHP with PDO_SQLITE and run against disposable fixtures.

See [public_html/README.md](public_html/README.md) for the detailed change history, deployment notes, configuration and available features.
