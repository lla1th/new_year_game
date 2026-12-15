# Деплой на сервер (CI/CD)

Workflow: `.github/workflows/deploy.yml`. Срабатывает **только на push в `master`** (и ручной запуск,
но job'ы дополнительно проверяют `github.ref == 'refs/heads/master'`). Ветка `v0.0.2` и PR ничего не деплоят.

Цепочка: `npm ci` → `npm test` → `npm run build` (с `VITE_BASE`) → rsync по SSH (на хост, не в контейнер) в
`$DEPLOY_PATH/releases/<sha>/` → атомарное переключение симлинка `current` → удаление релизов старше 3-х.
Неизменившиеся файлы (`public` ≈ 300 МБ) берутся жёсткими ссылками из прошлого релиза и не передаются.
Откат: `ln -sfn releases/<старый-sha> current.tmp && mv -Tf current.tmp current`.

Прежний `pages.yml` (GitHub Pages, только ручной запуск) не тронут.

## Одноразовая настройка сервера (всё через Docker)
Хосту нужны только Docker с compose-плагином, `rsync` (его вызывает CI по SSH) и пользователь для деплоя.
nginx на хосте не нужен: статику раздаёт контейнер nginx (`deploy/docker-compose.yml`).
```bash
# 1. На сервере, под root: пользователь без docker-прав (он только принимает файлы по SSH)
apt install -y rsync
adduser --disabled-password --gecos "" deploy
mkdir -p /var/www/new_year_game && chown deploy: /var/www/new_year_game
```
```bash
# 2. На своей машине: отдельный ключ только для деплоя
ssh-keygen -t ed25519 -f deploy_key -N "" -C "gh-actions-deploy"
# deploy_key.pub -> /home/deploy/.ssh/authorized_keys на сервере
# (chmod 700 ~/.ssh, chmod 600 ~/.ssh/authorized_keys)
```
```bash
# 3. На сервере (отдельный сервер, 80/443 свободны; фаервол: открыть 22, 80, 443)
git clone https://github.com/lla1th/new_year_game && cd new_year_game/deploy
cp .env.example .env      # по умолчанию: NGINX_CONF=http.conf, порты 80/443
docker compose up -d      # этап 1: сайт по HTTP
```
До первого деплоя сайт отдаёт 404 — это нормально: симлинка `current` ещё нет.

### HTTPS (Let's Encrypt через certbot)
A-запись домена уже должна указывать на сервер. Сертификат выпускается один раз, имя `site` фиксировано
(на него ссылается `nginx/https.conf`, поэтому домен в конфиге прописывать не нужно):
```bash
docker compose run --rm certbot certonly --webroot -w /var/www/certbot \
  --cert-name site -d game.example.com -m you@example.com --agree-tos
```
Затем переключите nginx на этап 2:
```bash
sed -i 's/^NGINX_CONF=.*/NGINX_CONF=https.conf/' .env
docker compose up -d --force-recreate web
```
Продление (certbot продлевает, когда остаётся менее трети срока) — раз в сутки по cron на хосте
(`crontab -e`):
```
17 4 * * * cd /home/<user>/new_year_game/deploy && docker compose run --rm certbot renew -q && docker compose exec -T web nginx -s reload
```
Проверка: `docker compose run --rm certbot renew --dry-run`.

Путь `/var/www/new_year_game` в compose должен совпадать с секретом `DEPLOY_PATH`.
Обновление конфигов/образа: `git pull && docker compose pull && docker compose up -d`
(сам контент игры обновляет CI — контейнер перезапускать не нужно).
Если выбран общий сервер с VPN на 80/443 — смените `HTTP_PORT`/`HTTPS_PORT` и пропустите HTTPS (без домена он невозможен).

## Секреты и переменные GitHub
Settings → Environments → **production** (там же можно включить обязательное подтверждение деплоя;
и ограничить окружение веткой `master`: Deployment branches → master).

| Тип | Имя | Значение |
|---|---|---|
| secret | `DEPLOY_HOST` | адрес сервера |
| secret | `DEPLOY_USER` | `deploy` |
| secret | `DEPLOY_PATH` | `/var/www/new_year_game` |
| secret | `DEPLOY_SSH_KEY` | приватный ключ `deploy_key` целиком |
| secret | `DEPLOY_KNOWN_HOSTS` | вывод `ssh-keyscan -t ed25519 <host>` (сверить отпечаток с сервером!) |
| secret | `DEPLOY_PORT` | опционально, по умолчанию 22 |
| variable | `DEPLOY_BASE` | опционально, base-путь сборки; по умолчанию `/` |
| variable | `DEPLOY_URL` | опционально, ссылка на сайт для страницы деплоя |

## Заметки
- `vite.config.ts`: `base` берётся из `VITE_BASE`, по умолчанию `/new_year_game/` (поведение для Pages не меняется).
- Если игра будет в подпути (`https://host/game/`) — задайте `DEPLOY_BASE=/game/` и поправьте конфиг nginx (`root`/`location` в `deploy/nginx/game.inc`).
- Ветки `master` в репозитории пока нет — workflow заработает после её создания/слияния `v0.0.2` в `master`.
