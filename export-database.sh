#!/bin/bash

# ===================================
# Database Export Script
# ===================================
# This script exports ALL data from the database to CSV files
# Usage: ./export-database.sh
# ===================================

echo "🔄 Експортиране на данни от базата данни..."

# Create export directory
mkdir -p database-export

# Export each table to CSV
echo "📋 Експортиране на users..."
psql $DATABASE_URL -c "COPY (SELECT * FROM users ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/users.csv

echo "👨‍🏫 Експортиране на teachers..."
psql $DATABASE_URL -c "COPY (SELECT * FROM teachers ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/teachers.csv

echo "👪 Експортиране на parents..."
psql $DATABASE_URL -c "COPY (SELECT * FROM parents ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/parents.csv

echo "👶 Експортиране на children..."
psql $DATABASE_URL -c "COPY (SELECT * FROM children ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/children.csv

echo "📚 Експортиране на courses..."
psql $DATABASE_URL -c "COPY (SELECT * FROM courses ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/courses.csv

echo "🔗 Експортиране на course_teachers..."
psql $DATABASE_URL -c "COPY (SELECT * FROM course_teachers ORDER BY course_id, teacher_id) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/course_teachers.csv

echo "📝 Експортиране на enrollments..."
psql $DATABASE_URL -c "COPY (SELECT * FROM enrollments ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/enrollments.csv

echo "💰 Експортиране на payments..."
psql $DATABASE_URL -c "COPY (SELECT * FROM payments ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/payments.csv

echo "📅 Експортиране на schedules..."
psql $DATABASE_URL -c "COPY (SELECT * FROM schedules ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/schedules.csv

echo "✅ Експортиране на tasks..."
psql $DATABASE_URL -c "COPY (SELECT * FROM tasks ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/tasks.csv

echo "🔔 Експортиране на task_completion_requests..."
psql $DATABASE_URL -c "COPY (SELECT * FROM task_completion_requests ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/task_completion_requests.csv

echo "🗑️  Експортиране на deletion_requests..."
psql $DATABASE_URL -c "COPY (SELECT * FROM deletion_requests ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/deletion_requests.csv

echo "📊 Експортиране на monthly_reports..."
psql $DATABASE_URL -c "COPY (SELECT * FROM monthly_reports ORDER BY created_at) TO STDOUT DELIMITER ',' CSV HEADER" > database-export/monthly_reports.csv

echo "✅ Готово! Всички данни са експортирани в папката database-export/"
echo "📁 Файлове:"
ls -lh database-export/
