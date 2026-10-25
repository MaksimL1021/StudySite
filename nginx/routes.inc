# Маршруты сайта. Один origin на всё: фронт и API, поэтому CORS не нужен.
#
#   /             -> landing container  (Next.js, :3000)
#   /api/users/   -> user container     (:8000; profile: name/email)
#   /api/courses  -> course container   (:8000; read-only catalogue)
#   /api/access   -> access container   (:8000; course entitlements)
#   /api/payments -> payment container  (:8000; purchases + history)
#   /api/progress -> progress container (:8000; per-course learning progress)
#   /api/content  -> content container  (:8000; course tasks, signed media URLs)
#   /api/         -> auth container     (:8000; /api prefix stripped, root_path=/api)
#
# nginx picks the longest matching prefix, so the specific routes win over /api/.
#
# Файл включается ВНУТРЬ server{} и держит всё, что от протокола не зависит.
# Поэтому он один на оба стека: локальный (http на :80) и прод (http + TLS на
# :443, см. prod.conf.template). Правка маршрута правится здесь один раз.

# Встроенный DNS Docker. Апстримы резолвятся В МОМЕНТ ЗАПРОСА, а не один раз
# при старте: пересобранный сервис возвращается с новым IP контейнера, и
# шлюз подхватывает его сам, без перезапуска. Именно поэтому маршруты ниже
# ходят через $переменную: обычный `proxy_pass http://course:8000` кэширует
# адрес при загрузке конфига, и после `up -d --build` часть сайта отдаёт
# 404/502, пока шлюз не перезапустят руками. valid=10s ограничивает, сколько
# держится уже разрешённый адрес.
resolver 127.0.0.11 valid=10s ipv6=off;

# Сжатие ответов. Важно прежде всего для JSON сервиса content: условия задач
# это русский текст, он жмётся в 9-19 раз (номер 18: 106 КБ -> 5 КБ). Без этого
# сжималась только HTML-страница, которую Next.js жмёт сам, а весь API шёл как
# есть. Уже сжатые ответы апстрима nginx не трогает (смотрит Content-Encoding),
# так что двойного сжатия страниц landing не будет.
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_comp_level 5;
# Мелочь жать дороже, чем отдать как есть: заголовок + такт CPU съедают выигрыш.
gzip_min_length 1024;
gzip_types
    application/json
    application/javascript
    application/manifest+json
    application/xml
    image/svg+xml
    text/css
    text/javascript
    text/plain
    text/xml;

# Общие заголовки, их наследуют все location ниже. X-Real-IP тут не украшение:
# по нему auth считает лимит попыток входа, и ставит его именно шлюз, затирая
# присланный клиентом (X-Forwarded-For для этого не годится, к нему nginx
# клиентское значение дописывает). Добавишь proxy_set_header внутрь location -
# наследование оборвётся ЦЕЛИКОМ, и придётся перечислять все четыре заново.
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
# На https-сервере сюда приедет "https", и сервисы увидят настоящую схему
# клиента, а не ту, по которой шлюз ходит в контейнер.
proxy_set_header X-Forwarded-Proto $scheme;

# ВАЖНО: с $переменной в proxy_pass nginx перестаёт сам срезать префикс
# location, поэтому каждый маршрут снимает `/api` явным rewrite
# (/api/courses -> /courses). У апстрима в proxy_pass намеренно нет пути.
location /api/users/ {
    set $upstream_user user;
    rewrite ^/api(/.*)$ $1 break;
    proxy_pass http://$upstream_user:8000;
}

# (/api/courses) and item (/api/courses/{id}) routes reach the service. nginx
# picks the longest matching prefix, so these win over /api/.



location /api/progress {
    set $upstream_progress progress;
    rewrite ^/api(/.*)$ $1 break;
    proxy_pass http://$upstream_progress:8000;
}

location /api/content {
    # Через этот маршрут админка заливает контент: приложенные файлы задач
    # (входные данные к №27 и подобным) и видео-разборы. Дефолтный лимит
    # nginx — 1 МБ, и файл побольше отбивался бы шлюзом HTML-страницей 413,
    # не доходя до сервиса. Потолок держим под видео; сами эндпоинты режут
    # своё: картинки и приложения — 15 МБ, разбор — гигабайты.
    client_max_body_size 3g;
    # Не буферизуем тело запроса на диск шлюза: разбор на гигабайт иначе
    # сначала целиком ложится в /var/cache nginx, и только потом уезжает в
    # сервис. Отдаём поток сразу, сервис льёт его в хранилище по частям.
    proxy_request_buffering off;
    # Заливка идёт долго, дефолтных 60 секунд на неё не хватает.
    proxy_read_timeout 1h;
    proxy_send_timeout 1h;
    set $upstream_content content;
    rewrite ^/api(/.*)$ $1 break;
    proxy_pass http://$upstream_content:8000;
}

location /api/ {
    set $upstream_auth auth;
    rewrite ^/api(/.*)$ $1 break;
    proxy_pass http://$upstream_auth:8000;
}

location / {
    set $upstream_landing landing;
    proxy_pass http://$upstream_landing:3000;
}

# Заголовки безопасности. Стоят на уровне server, то есть действуют на весь
# сайт сразу. ВАЖНО: add_header внутри любого location отменяет наследование
# ЦЕЛИКОМ, поэтому в location, где свои add_header есть (маршрут хранилища в
# tls.conf.template), нужные заголовки перечислены заново.
#
# Content-Security-Policy здесь намеренно НЕТ: Next.js раскладывает инлайновые
# скрипты, и осмысленный CSP требует nonce на каждый из них. Политика «на глаз»
# либо ничего не запрещает, либо молча ломает страницы, поэтому это отдельная
# задача, а не строчка в конфиге.
#
# Браузер не должен угадывать тип по содержимому: с угадыванием загруженный
# учеником .txt может быть исполнен как HTML в его же вкладке.
add_header X-Content-Type-Options "nosniff" always;
# Кликджекинг: страницу нельзя открыть в чужом фрейме. Своим фреймам (плеер
# внутри страницы работы) SAMEORIGIN не мешает.
add_header X-Frame-Options "SAMEORIGIN" always;
# Чужому сайту уходит только origin, а не полный путь: иначе по ссылке из
# условия задачи утекал бы адрес страницы курса целиком.
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
# Ничего из этого сайту не нужно, и спрашивать разрешения он не должен.
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
