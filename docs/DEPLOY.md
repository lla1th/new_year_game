# Деплой на сервер (CI/CD)

Workflow: `.github/workflows/deploy.yml`. Срабатывает **только на push в `master`** (и ручной запуск,
но job'ы дополнительно проверяют `github.ref == 'refs/heads/master'`). Ветка `v0.0.2` и PR ничего не деплоят.

Цепочка: `npm ci` → `npm test` → `npm run build` (с `VITE_BASE`) → rsync по SSH (на хост, не в контейнер) в
`$DEPLOY_PATH/releases/<sha>/` → атомарное переключение симлинка `current` → удаление релизов старше 3-х.
Неизменившиеся файлы (`public` ≈ 300 МБ) берутся жёсткими ссылками из прошлого релиза и не передаются.
Откат: `ln -sfn releases/<старый-sha> current.tmp && mv -Tf current.tmp current`.

`pages.yml` (GitHub Pages) тоже срабатывает на push в `master`. Деплой на свой сервер включается переменной репозитория `SERVER_DEPLOY=true`; пока её нет — workflow пропускается.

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

### Домен и HTTPS
Рассчитано на отдельный сервер со свободными 80/443. До `docker compose up -d`:
1. A-запись домена указывает на IP сервера (`dig +short game.example.com`).
2. В фаерволе открыты 22, 80, 443 (80 нужен Caddy для проверки домена).
3. В `.env`: `SITE_ADDRESS=game.example.com`.

Caddy сам получит и продлит сертификат; ничего настраивать в cron не нужно.
Если на сервере 80/443 заняты (например, VPN) и домена нет: `SITE_ADDRESS=:80`, `HTTP_PORT=8080` —
игра по HTTP на `http://<ip>:8080`.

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

## Таймер выхода
До момента `releaseAt` из `release.json` на сервере вместо игры открывается экран обратного отсчёта
(дни/часы/минуты/секунды); в ноль он сам сменяется игрой. Пока идёт отсчёт, игра не грузится.
**Пересборка не нужна:** файл читается при каждом открытии страницы, а открытая вкладка перечитывает
его раз в минуту.

Файл лежит вне релизов, деплой его не трогает (Caddy отдаёт его без кэша, см. `deploy/Caddyfile`):
```bash
# на сервере, под пользователем deploy (образец — deploy/release.example.json)
cat > /var/www/new_year_game/release.json <<'JSON'
{ "releaseAt": "2026-12-31T23:00:00+03:00", "previewKey": "мой-ключ" }
JSON
```
После правки Caddyfile: `cd new_year_game/deploy && git pull && docker compose restart`.

- `releaseAt` — ISO 8601 **с поясом** (`+03:00` — Москва). Без пояса время считается по часам устройства игрока.
- Открыть игру досрочно — поставить прошедшую дату или удалить файл. Нет файла, не JSON, не дата —
  таймера нет, игра открыта.
- Отсчёт идёт по часам **сервера** (заголовок `Date`), перевод часов на телефоне игру не откроет.
- `previewKey` (необязательно): `https://…/?preview=<ключ>` открывает игру до срока и запоминается в этом
  браузере. Файл публичный, ключ виден любому, кто его откроет, — это защита от случайного захода, не секрет.
- Dev-сервер (`npm run dev`) таймером не закрывается; `?countdown=1` показывает экран отсчёта для проверки вида.
- GitHub Pages (`pages.yml`): файл берётся из `public/release.json` и попадает в сборку — чтобы сменить дату, правим его в `master` (деплой займёт пару минут).

## Заметки
- `vite.config.ts`: `base` берётся из `VITE_BASE`, по умолчанию `/new_year_game/` (поведение для Pages не меняется).
- Если игра будет в подпути (`https://host/game/`) — задайте `DEPLOY_BASE=/game/` и поправьте `Caddyfile` (`handle_path /game/*`).

## Свой домен на GitHub Pages
1. **Переменная репозитория** (Settings → Secrets and variables → Actions → Variables): `PAGES_BASE` = `/`.
   Без неё сборка остаётся под `/new_year_game/` и на своём домене пропадут картинки и скрипты.
2. **DNS у регистратора** (значения из документации GitHub Pages; удалите записи по умолчанию, которые ставит регистратор):
   - поддомен (`game.example.com`): `CNAME` → `lla1th.github.io` (без имени репозитория);
   - корень домена (`example.com`): `A` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     (по желанию `AAAA` → `2606:50c0:8000::153` … `8003::153`) или `ALIAS`/`ANAME` → `lla1th.github.io`;
   - для `www` вместе с корнем — дополнительно `CNAME www` → `lla1th.github.io`.
   Не используйте wildcard-записи `*.example.com`.
3. **Settings → Pages → Custom domain**: введите домен и Save, дождитесь проверки DNS, включите **Enforce HTTPS**
   (сертификат выпускается автоматически, может занять до ~часа).
4. Перезапустите workflow «Deploy to GitHub Pages» (Actions → Run workflow), чтобы сборка прошла с `PAGES_BASE=/`.
   Файл `CNAME` в репозиторий класть не нужно: при публикации через Actions он игнорируется.

## Докачка игры при запуске
До главного меню игра скачивает все картинки, звук (один формат — тот, что будет играть браузер) и ролики
с экраном процентов (`src/game/assets/preload.ts`, список файлов собирает `tools/preload/vitePlugin.ts`).
Картинки и звук ложатся в HTTP-кэш браузера, поэтому важен заголовок Caddy `Cache-Control` на `/assets/*`
(сейчас `max-age=3600`; после часа браузер переспрашивает сервер и получает 304 без тела).
Ролики держатся в памяти вкладки как Blob. На dev-сервере докачка выключена, включить — `?preload=1`.
