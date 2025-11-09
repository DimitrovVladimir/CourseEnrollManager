# 🚀 Ръководство за хостване на приложението на друго място

Това ръководство обяснява как да хоствате приложението на друго място (извън Replit).

## 📋 Предварителни изисквания

1. **Node.js** (версия 18 или по-нова)
2. **PostgreSQL база данни** (версия 13 или по-нова)
3. **Git** (за клониране на кода)

## 🗄️ Стъпка 1: Експорт на данните от Replit

### Метод 1: Използвайте скрипта за експорт

1. В Replit, отворете Shell
2. Направете скрипта изпълним:
   ```bash
   chmod +x export-database.sh
   ```
3. Стартирайте експорта:
   ```bash
   ./export-database.sh
   ```
4. Това ще създаде папка `database-export/` с всички CSV файлове
5. Изтеглете цялата папка `database-export/`

### Метод 2: Ръчен експорт (алтернатива)

```bash
# Експорт на всички таблици
psql $DATABASE_URL -c "COPY (SELECT * FROM users) TO STDOUT CSV HEADER" > users.csv
psql $DATABASE_URL -c "COPY (SELECT * FROM teachers) TO STDOUT CSV HEADER" > teachers.csv
psql $DATABASE_URL -c "COPY (SELECT * FROM parents) TO STDOUT CSV HEADER" > parents.csv
psql $DATABASE_URL -c "COPY (SELECT * FROM children) TO STDOUT CSV HEADER" > children.csv
# ... и т.н. за всички таблици
```

## 📦 Стъпка 2: Изтегляне на кода

### От Replit:

1. Кликнете на **трите точки** (⋮) в Files панела
2. Изберете **Download as zip**
3. Разархивирайте файловете на вашия компютър

### Алтернативно (ако използвате Git):

```bash
git clone <your-replit-git-url>
cd <project-folder>
```

## 🔧 Стъпка 3: Настройка на новата среда

### 1. Създайте нова PostgreSQL база данни

#### Локално (с Docker):
```bash
docker run -d \
  --name course-management-db \
  -e POSTGRES_PASSWORD=yourpassword \
  -e POSTGRES_DB=coursedb \
  -p 5432:5432 \
  postgres:15
```

#### Или използвайте облачна услуга:
- **Neon** (https://neon.tech) - безплатен план
- **Supabase** (https://supabase.com) - безплатен план  
- **Railway** (https://railway.app) - безплатен план
- **Render** (https://render.com) - безплатен план

### 2. Инсталирайте зависимостите

```bash
npm install
```

### 3. Създайте `.env` файл

Създайте файл `.env` в корена на проекта:

```env
# Database
DATABASE_URL=postgresql://username:password@host:5432/dbname
PGHOST=localhost
PGPORT=5432
PGUSER=username
PGPASSWORD=password
PGDATABASE=dbname

# Session Secret (генерирайте сигурен случаен стринг)
SESSION_SECRET=your-very-secure-random-string-here

# Port (по избор)
PORT=3000
```

**ВАЖНО:** Генерирайте сигурен `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Създайте схемата на базата данни

```bash
npm run db:push
```

Това ще създаде всички таблици в новата база данни.

## 📥 Стъпка 4: Импорт на данните

### Метод 1: Използвайте скрипта за импорт

1. Копирайте папката `database-export/` в проекта
2. Направете скрипта изпълним:
   ```bash
   chmod +x import-database.sh
   ```
3. Стартирайте импорта:
   ```bash
   ./import-database.sh
   ```

### Метод 2: Ръчен импорт

```bash
psql $DATABASE_URL -c "\COPY users FROM 'database-export/users.csv' CSV HEADER"
psql $DATABASE_URL -c "\COPY teachers FROM 'database-export/teachers.csv' CSV HEADER"
psql $DATABASE_URL -c "\COPY parents FROM 'database-export/parents.csv' CSV HEADER"
psql $DATABASE_URL -c "\COPY children FROM 'database-export/children.csv' CSV HEADER"
# ... и т.н. за всички таблици
```

## 🚀 Стъпка 5: Стартиране на приложението

### За development:
```bash
npm run dev
```

### За production:
```bash
npm run build
npm start
```

Приложението ще бъде достъпно на: `http://localhost:3000`

## 🌐 Стъпка 6: Хостване на публичен сървър

### Опция 1: Railway (препоръчително)

1. Качете кода в GitHub
2. Отидете на https://railway.app
3. Кликнете "New Project" → "Deploy from GitHub repo"
4. Изберете вашия репозитори
5. Добавете Environment Variables:
   - `DATABASE_URL` (Railway може автоматично да създаде PostgreSQL база)
   - `SESSION_SECRET`
6. Railway автоматично ще deploy-не приложението

### Опция 2: Render

1. Качете кода в GitHub
2. Отидете на https://render.com
3. Кликнете "New +" → "Web Service"
4. Свържете вашия GitHub репозитори
5. Настройте:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
6. Добавете Environment Variables
7. Създайте PostgreSQL база данни от Render панела

### Опция 3: Vercel + Neon

1. Качете кода в GitHub
2. Създайте база данни в Neon (https://neon.tech)
3. Отидете на https://vercel.com
4. Import проекта от GitHub
5. Добавете Environment Variables
6. Deploy!

## 🔐 Важни бележки за сигурност

1. **НИКОГА** не споделяйте вашия `SESSION_SECRET`
2. **НИКОГА** не commit-вайте `.env` файла в Git
3. Добавете `.env` в `.gitignore`:
   ```
   .env
   .env.local
   ```
4. Използвайте силни пароли за базата данни
5. При production, използвайте HTTPS

## 👥 Потребителски акаунти

След импорт на данните, ще имате следните акаунти:

**Администратор:**
- Username: `admin`
- Password: `admin`

**Учители:**
- Username: `ивка` / Password: `password`
- Username: `нина` / Password: `password`
- Username: `марианка` / Password: `password`
- Username: `илияна` / Password: `password`

⚠️ **ВАЖНО:** Сменете паролите след първото влизане!

## 🆘 Помощ при проблеми

### Грешка при свързване с базата данни
- Проверете `DATABASE_URL` в `.env`
- Уверете се че PostgreSQL сървърът работи
- Проверете firewall правилата

### Грешка "Cannot find module"
```bash
rm -rf node_modules package-lock.json
npm install
```

### Грешка при импорт на данни
- Уверете се че сте стартирали `npm run db:push` преди импорта
- Проверете че CSV файловете са в правилния формат

## 📞 Поддръжка

За въпроси или проблеми, проверете:
- `replit.md` - документация на проекта
- GitHub Issues (ако проектът е в GitHub)

---

Успех с хостването! 🎉
