#!/bin/bash

# ===================================
# Database Import Script
# ===================================
# This script imports ALL data from CSV files to a new database
# Usage: ./import-database.sh
# 
# IMPORTANT: Run schema migrations FIRST:
#   npm run db:push
# ===================================

echo "🔄 Импортиране на данни в базата данни..."
echo "⚠️  ВНИМАНИЕ: Уверете се че сте стартирали 'npm run db:push' преди това!"
read -p "Продължавате? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]
then
    exit 1
fi

# Check if export directory exists
if [ ! -d "database-export" ]; then
    echo "❌ Грешка: Папката database-export не съществува!"
    echo "Моля, първо експортирайте данните с ./export-database.sh"
    exit 1
fi

# Disable triggers to avoid foreign key issues
echo "🔓 Временно изключване на ограниченията..."
psql $DATABASE_URL -c "SET session_replication_role = 'replica';"

# Clear existing data (in correct order to avoid FK violations)
echo "🗑️  Изтриване на съществуващи данни..."
psql $DATABASE_URL -c "TRUNCATE TABLE task_completion_requests CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE deletion_requests CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE monthly_reports CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE schedules CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE payments CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE enrollments CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE tasks CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE course_teachers CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE children CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE parents CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE courses CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE teachers CASCADE;"
psql $DATABASE_URL -c "TRUNCATE TABLE users CASCADE;"

# Import each table from CSV (in correct order)
echo "📥 Импортиране на users..."
psql $DATABASE_URL -c "\COPY users FROM 'database-export/users.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на teachers..."
psql $DATABASE_URL -c "\COPY teachers FROM 'database-export/teachers.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на parents..."
psql $DATABASE_URL -c "\COPY parents FROM 'database-export/parents.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на children..."
psql $DATABASE_URL -c "\COPY children FROM 'database-export/children.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на courses..."
psql $DATABASE_URL -c "\COPY courses FROM 'database-export/courses.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на course_teachers..."
psql $DATABASE_URL -c "\COPY course_teachers FROM 'database-export/course_teachers.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на enrollments..."
psql $DATABASE_URL -c "\COPY enrollments FROM 'database-export/enrollments.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на payments..."
psql $DATABASE_URL -c "\COPY payments FROM 'database-export/payments.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на schedules..."
psql $DATABASE_URL -c "\COPY schedules FROM 'database-export/schedules.csv' DELIMITER ',' CSV HEADER"

echo "📥 Импортиране на tasks..."
psql $DATABASE_URL -c "\COPY tasks FROM 'database-export/tasks.csv' DELIMITER ',' CSV HEADER"

if [ -f "database-export/task_completion_requests.csv" ]; then
    echo "📥 Импортиране на task_completion_requests..."
    psql $DATABASE_URL -c "\COPY task_completion_requests FROM 'database-export/task_completion_requests.csv' DELIMITER ',' CSV HEADER"
fi

if [ -f "database-export/deletion_requests.csv" ]; then
    echo "📥 Импортиране на deletion_requests..."
    psql $DATABASE_URL -c "\COPY deletion_requests FROM 'database-export/deletion_requests.csv' DELIMITER ',' CSV HEADER"
fi

if [ -f "database-export/monthly_reports.csv" ]; then
    echo "📥 Импортиране на monthly_reports..."
    psql $DATABASE_URL -c "\COPY monthly_reports FROM 'database-export/monthly_reports.csv' DELIMITER ',' CSV HEADER"
fi

# Re-enable triggers
echo "🔒 Връщане на ограниченията..."
psql $DATABASE_URL -c "SET session_replication_role = 'origin';"

echo "✅ Готово! Всички данни са импортирани успешно!"
