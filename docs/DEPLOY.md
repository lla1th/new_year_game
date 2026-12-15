# Деплой на сервер (CI/CD)

Workflow: `.github/workflows/deploy.yml`. Срабатывает **только на push в `master`** (и ручной запуск,
но job'ы дополнительно проверяют `github.ref == 'refs/heads/master'`). Ветка `v0.0.2` и PR ничего не деплоят.

Цепочка: `npm ci` → `npm test` → `npm run build` (с `VITE_BASE`) → rsync по SSH в
`$DEPLOY_PATH/releases/<sha>/` → атомарное переключение симлинка `current` → удаление релизов старше 3-х.
Неизменившиеся файлы (`public` ≈ 300 МБ) берутся жёсткими ссылками из прошлого релиза и не передаются.
Откат: `ln -sfn releases/<старый-sha> current.tmp && mv -Tf current.tmp current`.

Прежний `pages.yml` (GitHub Pages, только ручной запуск) не тронут.

## Одноразовая настройка сервера
```bash
# на сервере (Debian/Ubuntu), под root
apt install -y nginx rsync
adduser --disabled-password --gecos "" deploy
mkdir -p /var/www/new_year_game && chown deploy: /var/www/new_year_game
# отдельный ключ только для деплоя (на своей машине):
ssh-keygen -t ed25519 -f deploy_key -N "" -C "gh-actions-deploy"
# содержимое deploy_key.pub добавить в /home/deploy/.ssh/authorized_keys
```
Конфиг nginx — `deploy/nginx.conf.example` (корень `/var/www/new_year_game/current`). HTTPS: `certbot --nginx`.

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
- Если игра будет в подпути (`https://host/game/`) — задайте `DEPLOY_BASE=/game/` и поправьте `root/location` в nginx.
- Ветки `master` в репозитории пока нет — workflow заработает после её создания/слияния `v0.0.2` в `master`.
