# Общие правила раздачи игры (подключается из http.conf и https.conf).
root /srv/current;
index index.html;

# Хэшированные js/css Vite лежат в /assets/ рядом с НЕхэшированными игровыми ассетами
# (public/assets), поэтому вечный кэш — только для файлов с хэшем в имени.
location ~* "-[A-Za-z0-9_-]{8}\.(js|css)$" {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
}
location /assets/ {
    add_header Cache-Control "public, max-age=3600";
    try_files $uri =404;
}
location = /index.html {
    add_header Cache-Control "no-cache";
}
location / {
    try_files $uri $uri/ /index.html;
}
