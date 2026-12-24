# СпортПрокат — учёт аренды спортивного инвентаря

Курсовой проект по дисциплине «Программирование на Java».
Серверная часть — **чистая Java (JDK 17)**: без Spring, без сервлет-контейнера,
без ORM. Клиентская часть — HTML/CSS/JavaScript без фреймворков.

## Стек

| Компонент        | Технология |
|------------------|------------|
| HTTP-сервер      | `com.sun.net.httpserver.HttpServer` (стандартная библиотека JDK) |
| База данных      | MySQL 8.0, InnoDB, utf8mb4 (10 таблиц) |
| Доступ к БД      | JDBC, `mysql-connector-j`, только `PreparedStatement` |
| Транзакции       | `setAutoCommit(false)` + `commit` / `rollback`, блокировки `SELECT ... FOR UPDATE` |
| Пароли           | PBKDF2WithHmacSHA256 (`javax.crypto`), 120 000 итераций, соль |
| JSON             | собственный сериализатор и парсер (без внешних библиотек) |
| Загрузка файлов  | собственный разбор `multipart/form-data` |
| Клиент           | HTML5, CSS3, JavaScript ES2020, Fetch API |

## Требования

- JDK 17 или новее (`java -version`, `javac -version`)
- MySQL 8.0 (подойдёт сервер из AMPPS или любой другой)
- Файл драйвера `mysql-connector-j.jar` (скачивается один раз, см. ниже)

## Структура проекта
