@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem Порт 8081, потому что 8080 занят веб-сервером Postgres (EDB)
set PORT=8081

if not exist mysql-connector-j.jar (
  echo НЕ НАЙДЕН ДРАЙВЕР mysql-connector-j.jar
  echo Скачайте и положите рядом:
  echo https://repo1.maven.org/maven2/com/mysql/mysql-connector-j/8.4.0/mysql-connector-j-8.4.0.jar
  pause
  exit /b 1
)

if not exist Server.class (
  echo Компиляция...
  javac -encoding UTF-8 -cp mysql-connector-j.jar Server.java
  if errorlevel 1 (
    echo ОШИБКА КОМПИЛЯЦИИ
    pause
    exit /b 1
  )
)

echo Запуск сервера...
java -Dfile.encoding=UTF-8 -cp ".;mysql-connector-j.jar" Server
pause