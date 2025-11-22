#!/bin/bash

echo "================================================="
echo "  Импортиране на данни в Production база данни  "
echo "================================================="
echo ""
echo "ИНСТРУКЦИИ:"
echo "1. Отидете в Publishing раздел"
echo "2. Вземете Production DATABASE_URL"
echo "   (Environment Variables -> DATABASE_URL)"
echo "3. Paste-нете го тук когато ви бъде поискан"
echo ""
echo "------------------------------------------------"
echo ""

read -p "Paste-нете Production DATABASE_URL тук: " PROD_DB_URL

echo ""
echo "📁 Импортиране на данните..."
echo ""

# Изпълни SQL файла в production базата
psql "$PROD_DB_URL" < data_export_backup.sql

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ ГОТОВО! Всички данни са успешно импортирани в Production!"
  echo ""
else
  echo ""
  echo "❌ Грешка при импортиране. Моля проверете DATABASE_URL."
  echo ""
fi
