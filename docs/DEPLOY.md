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
nginx на хосте не нужен: статику раздаёт контейнер Caddy (`deploy/docker-compose.yml`).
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
# 3. На сервере: поднять контейнер (один раз; под пользователем с доступом к docker)
git clone https://github.com/lla1th/new_year_game && cd new_year_game/deploy
cp .env.example .env      # поправить порты/адрес, см. ниже
docker compose up -d
```
До первого деплоя сайт отдаёт 404 — это нормально: симлинка `current` ещё нет.

### Порты и VPN
Контейнер с VPN уже может занимать 80/443 — проверьте: `ss -tlnp | grep -E ':(80|443)\b'`.
- **80/443 заняты или не хочется их трогать** (по умолчанию): игра на `http://<ip>:8080`
  (`HTTP_PORT=8080`, `SITE_ADDRESS=:80`). Без домена и HTTPS — для подарка по IP это работает,
  но на телефоне без HTTPS не заработает ничего, что требует secure context (проверьте полноэкранный режим/аудио).
- **80/443 свободны и есть домен** (A-запись на сервер): в `.env` — `SITE_ADDRESS=game.example.com`,
  `HTTP_PORT=80`, `HTTPS_PORT=443`. Caddy сам получит и продлит сертификат Let's Encrypt
  (порты 80/443 должны быть доступны снаружи; фаервол — открыть).
- **На 80/443 уже стоит другой прокси** (nginx/Traefik): оставьте `HTTP_PORT=8080` и добавьте в него
  проксирование на `127.0.0.1:8080` (для этого в compose замените `"${HTTP_PORT}:80"` на `"127.0.0.1:${HTTP_PORT}:80"`).
- VPN-контейнеру compose ничего не меняет: у Caddy своя сеть Docker и только перечисленные порты.
  Если VPN работает в режиме `network_mode: host` и слушает нужный порт — выберите другой `HTTP_PORT`.

Путь `/var/www/new_year_game` в compose должен совпадать с секретом `DEPLOY_PATH`.
Обновление Caddyfile/образа: `git pull && docker compose pull && docker compose up -d`
(сам контент игры обновляет CI — контейнер перезапускать не нужно).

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
- Если игра будет в подпути (`https://host/game/`) — задайте `DEPLOY_BASE=/game/` и поправьте `Caddyfile` (`handle_path /game/*`).
- Ветки `master` в репозитории пока нет — workflow заработает после её создания/слияния `v0.0.2` в `master`.
