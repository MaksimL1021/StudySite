-- Роль sfc_app: от неё сервисы ходят в базу в рантайме.
--
-- Зачем: POSTGRES_USER (sfc) это суперюзер, который создаёт сам образ postgres.
-- Пока сервисы ходили им, любая будущая ошибка в одном сервисе (инъекция,
-- утёкший .env) означала бы полные права на всю базу, включая COPY TO PROGRAM,
-- то есть выполнение команд на хосте базы. sfc остаётся break-glass суперюзером
-- для бэкапов, восстановления и ручного psql, а рантайм живёт под sfc_app.
--
-- Запуск (пароль передаётся параметром, в файле его нет):
--   psql -v ON_ERROR_STOP=1 -v pw='...' -U sfc -d sfc -f app-role.sql
--
-- Скрипт идемпотентный: повторный прогон только синхронизирует пароль и права.

-- 1. Сама роль. CREATE ROLE IF NOT EXISTS в постгресе нет, поэтому через DO.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sfc_app') THEN
        CREATE ROLE sfc_app;
    END IF;
END
$$;

ALTER ROLE sfc_app WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION
    PASSWORD :'pw';

-- 2. Права на базу и схему. CREATE на public нужен: alembic создаёт таблицы, а в
-- postgres 15+ это право у PUBLIC отобрано, и без явного гранта миграции упадут.
GRANT CONNECT ON DATABASE :"DBNAME" TO sfc_app;
GRANT USAGE, CREATE ON SCHEMA public TO sfc_app;

-- 3. Владение уже существующими объектами. Именно владение, а не гранты: alembic
-- делает DDL (ALTER TABLE, DROP, CREATE INDEX), а это умеет только владелец.
-- REASSIGN OWNED BY здесь не годится: он трогает и общие объекты, включая саму базу.
DO $$
DECLARE
    obj record;
BEGIN
    FOR obj IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I OWNER TO sfc_app', obj.tablename);
    END LOOP;
    FOR obj IN SELECT sequencename FROM pg_sequences WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER SEQUENCE public.%I OWNER TO sfc_app', obj.sequencename);
    END LOOP;
    FOR obj IN
        SELECT t.typname
        FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public' AND t.typtype = 'e'
    LOOP
        EXECUTE format('ALTER TYPE public.%I OWNER TO sfc_app', obj.typname);
    END LOOP;
END
$$;

-- ALTER DEFAULT PRIVILEGES не нужен: всё новое создаёт сам sfc_app и сразу владеет.

SELECT rolname, rolsuper, rolcanlogin FROM pg_roles WHERE rolname = 'sfc_app';
