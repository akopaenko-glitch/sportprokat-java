-- ============================================================
-- СпортПрокат · схема базы данных и демонстрационный набор
-- СУБД: MySQL 8.0 (InnoDB, utf8mb4)
--
-- ВНИМАНИЕ: скрипт создаёт базу с нуля.
-- Если база sport_prokat уже существует и в ней рабочие данные —
-- НЕ выполняйте скрипт целиком (он не удаляет базу, но вставки
-- упадут на дубликатах первичных ключей).
-- ============================================================

CREATE DATABASE IF NOT EXISTS sport_prokat
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sport_prokat;

-- ------------------------------------------------------------
-- 1. Роли пользователей
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  id   BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. Учётные записи (сотрудники и клиенты)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  login         VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  role_id       BIGINT       NOT NULL,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. Карточки клиентов
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clients (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id         BIGINT UNIQUE,
  phone           VARCHAR(20) NOT NULL,
  email           VARCHAR(100),
  passport_number VARCHAR(20),
  full_name       VARCHAR(100),
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. Категории инвентаря
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL UNIQUE,
  icon        VARCHAR(10),
  description TEXT,
  photo       VARCHAR(500)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. Тарифные сетки категорий
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tariffs (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  category_id    BIGINT        NOT NULL,
  name           VARCHAR(50)   NOT NULL,
  price_per_hour DECIMAL(10,2) NOT NULL CHECK (price_per_hour >= 0),
  price_day      DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_d1       DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_d2       DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_d3       DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_week     DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_month    DECIMAL(10,2) NOT NULL DEFAULT 0,
  deposit_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_active      TINYINT(1)    NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. Единицы инвентаря (учётные единицы парка)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipment (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  category_id    BIGINT      NOT NULL,
  tariff_id      BIGINT      NOT NULL,
  serial_number  VARCHAR(50) NOT NULL UNIQUE,
  model          VARCHAR(100),
  status         VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
  condition_note TEXT,
  photo          VARCHAR(500),
  purchase_date  DATE,
  CONSTRAINT chk_eq_status
    CHECK (status IN ('AVAILABLE','RENTED','MAINTENANCE','WRITTEN_OFF')),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (tariff_id)   REFERENCES tariffs(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. Договоры аренды
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rentals (
  id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
  client_id             BIGINT    NOT NULL,
  created_by_user_id    BIGINT    NOT NULL,
  start_date_time       DATETIME  NOT NULL,
  planned_end_date_time DATETIME  NOT NULL,
  fact_end_date_time    DATETIME,
  status                VARCHAR(20) NOT NULL DEFAULT 'NEW',
  total_cost            DECIMAL(10,2) NOT NULL DEFAULT 0,
  deposit_amount        DECIMAL(10,2) NOT NULL DEFAULT 0,
  comment               TEXT,
  CONSTRAINT chk_rental_status
    CHECK (status IN ('NEW','PAID','ACTIVE','RETURNED','CANCELLED','OVERDUE')),
  CONSTRAINT chk_rental_period
    CHECK (planned_end_date_time > start_date_time),
  FOREIGN KEY (client_id)          REFERENCES clients(id),
  FOREIGN KEY (created_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. Состав аренды (связь «многие-ко-многим» аренда–инвентарь)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rental_items (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  rental_id      BIGINT        NOT NULL,
  equipment_id   BIGINT        NOT NULL,
  price_per_hour DECIMAL(10,2) NOT NULL,
  CONSTRAINT uq_rental_equipment UNIQUE (rental_id, equipment_id),
  FOREIGN KEY (rental_id)    REFERENCES rentals(id)    ON DELETE CASCADE,
  FOREIGN KEY (equipment_id) REFERENCES equipment(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 9. Журнал платежей
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  rental_id      BIGINT        NOT NULL,
  amount         DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  payment_type   VARCHAR(20)   NOT NULL,
  payment_method VARCHAR(20),
  status         VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_pay_type
    CHECK (payment_type IN ('RENT','DEPOSIT','DAMAGE','PENALTY')),
  CONSTRAINT chk_pay_method
    CHECK (payment_method IN ('CASH','CARD')),
  CONSTRAINT chk_pay_status
    CHECK (status IN ('PENDING','COMPLETED','REFUNDED')),
  FOREIGN KEY (rental_id) REFERENCES rentals(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 10. Заявки на техническое обслуживание
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS maintenance (
  id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
  equipment_id       BIGINT      NOT NULL,
  created_by_user_id BIGINT      NOT NULL,
  defect_description TEXT        NOT NULL,
  repair_cost        DECIMAL(10,2),
  status             VARCHAR(20) NOT NULL DEFAULT 'OPEN',
  created_at         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at          DATETIME,
  CONSTRAINT chk_maint_status
    CHECK (status IN ('OPEN','IN_PROGRESS','DONE')),
  FOREIGN KEY (equipment_id)       REFERENCES equipment(id),
  FOREIGN KEY (created_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Индексы для типовых запросов
-- ------------------------------------------------------------
CREATE INDEX idx_users_role            ON users(role_id);
CREATE INDEX idx_equipment_cat_status  ON equipment(category_id, status);
CREATE INDEX idx_rentals_client        ON rentals(client_id);
CREATE INDEX idx_rentals_status        ON rentals(status);
CREATE INDEX idx_rental_items_equipment ON rental_items(equipment_id);
CREATE INDEX idx_payments_rental       ON payments(rental_id);
CREATE INDEX idx_maintenance_equipment ON maintenance(equipment_id);

-- ============================================================
-- ДЕМОНСТРАЦИОННЫЙ НАБОР
-- 3 роли, 2 сотрудника, 1 клиент, 4 категории, 4 тарифа,
-- 16 единиц парка, 3 аренды, 5 платежей, 2 заявки на ТО
-- ============================================================

INSERT INTO roles(id, name) VALUES
 (1,'CLIENT'), (2,'OPERATOR'), (3,'ADMIN');

-- Пароли демо-доступов: admin123 и operator123 (хэш SHA-256;
-- при первом входе сервер автоматически заменит его на PBKDF2)
INSERT INTO users(id, login, password_hash, full_name, role_id) VALUES
 (1,'admin',     SHA2('admin123',256),    'Администратор проката', 3),
 (2,'operator1', SHA2('operator123',256), 'Иванов Иван Иванович',  2);

INSERT INTO clients(id, user_id, phone, email, passport_number, full_name) VALUES
 (1, NULL, '+7 999 000-00-01', 'client1@mail.ru', '4010 123456',
  'Иванов Иван Иванович');

INSERT INTO categories(id, name, icon, description) VALUES
 (1,'Велосипеды',       '🚲','Стандартные, горные, складные'),
 (2,'Самокаты',         '🛴','Механические и электросамокаты'),
 (3,'Лыжи и сноуборды', '⛷️','Горные и беговые лыжи, сноуборды'),
 (4,'Доп. инвентарь',   '🪖','Шлемы, замки, фонари');

INSERT INTO tariffs(id, category_id, name, price_per_hour, price_day,
                    price_d1, price_d2, price_d3, price_week, price_month,
                    deposit_amount) VALUES
 (1,1,'Стандарт', 400,1300,1400,1800,2500,4000,8000,10000),
 (2,2,'Стандарт', 300, 900,1000,1400,1900,3000,6000, 5000),
 (3,3,'Стандарт', 350,1100,1200,1600,2200,3500,7000, 8000),
 (4,4,'Аксессуар',150, 150, 150, 150, 150, 300, 700,    0);

INSERT INTO equipment(id, category_id, tariff_id, serial_number, model,
                      status, condition_note) VALUES
 ( 1,1,1,'BIKE-001',   'Stels Navigator 500', 'AVAILABLE',  'Стандартный'),
 ( 2,1,1,'BIKE-002',   'Merida Crossway 20',  'AVAILABLE',  'Горный, 21 передача'),
 ( 3,1,1,'BIKE-003',   'Forward Apache 27.5', 'RENTED',     'Горный'),
 ( 4,1,1,'BIKE-004',   'Dahon Mu D8',         'AVAILABLE',  'Складной'),
 ( 5,1,1,'BIKE-005',   'Electra Townie 7D',   'MAINTENANCE','Комфорт-класс'),
 ( 6,2,2,'SCOOTER-001','Kugoo S3',            'AVAILABLE',  'Электросамокат'),
 ( 7,2,2,'SCOOTER-002','Ninebot Max G30',     'AVAILABLE',  'Электросамокат'),
 ( 8,2,2,'SCOOTER-003','Oxelo Town 7',        'AVAILABLE',  'Механический'),
 ( 9,3,3,'SKI-001',    'Atomic Vantage 79',   'AVAILABLE',  'Горные лыжи'),
 (10,3,3,'SKI-002',    'Fischer Race Jr',     'AVAILABLE',  'Беговые лыжи'),
 (11,3,3,'SNB-001',    'Burton Ripcord 152',  'AVAILABLE',  'Сноуборд'),
 (12,4,4,'ACC-001',    'Шлем Giro Scamp',     'AVAILABLE',  'Размер M'),
 (13,4,4,'ACC-002',    'Велозамок Kryptonite','AVAILABLE',  'U-lock'),
 (14,1,1,'BIKE-006',   'Stels Navigator 500', 'AVAILABLE',  'Стандартный'),
 (15,1,1,'BIKE-007',   'Stels Navigator 500', 'MAINTENANCE','Замена цепи'),
 (16,2,2,'SCOOTER-004','Kugoo S3',            'AVAILABLE',  'Электросамокат');

-- Аренда 1: активная с просрочкой (план был 2 часа назад)
-- Аренда 2: новая, ожидает оплаты (начало через 2 часа)
-- Аренда 3: закрытая, возврат на час позже плана
INSERT INTO rentals(id, client_id, created_by_user_id, start_date_time,
                    planned_end_date_time, fact_end_date_time, status,
                    total_cost, deposit_amount, comment) VALUES
 (1,1,2, DATE_SUB(NOW(), INTERVAL 6 HOUR),
         DATE_SUB(NOW(), INTERVAL 2 HOUR), NULL, 'ACTIVE',   1600,10000,''),
 (2,1,2, DATE_ADD(NOW(), INTERVAL 2 HOUR),
         DATE_ADD(NOW(), INTERVAL 5 HOUR), NULL, 'NEW',       900, 5000,'Нужен шлем'),
 (3,1,2, DATE_SUB(NOW(), INTERVAL 30 HOUR),
         DATE_SUB(NOW(), INTERVAL 27 HOUR),
         DATE_SUB(NOW(), INTERVAL 26 HOUR), 'RETURNED',      1400, 8000,'');

INSERT INTO rental_items(rental_id, equipment_id, price_per_hour) VALUES
 (1,3,400), (2,6,300), (3,9,350);

INSERT INTO payments(rental_id, amount, payment_type, payment_method,
                     status, created_at) VALUES
 (1, 1600,  'RENT',    'CARD', 'COMPLETED', DATE_SUB(NOW(), INTERVAL 6 HOUR)),
 (1, 10000, 'DEPOSIT', 'CASH', 'COMPLETED', DATE_SUB(NOW(), INTERVAL 6 HOUR)),
 (3, 1400,  'RENT',    'CARD', 'COMPLETED', DATE_SUB(NOW(), INTERVAL 30 HOUR)),
 (3, 8000,  'DEPOSIT', 'CASH', 'REFUNDED',  DATE_SUB(NOW(), INTERVAL 30 HOUR)),
 (3, 350,   'PENALTY', 'CARD', 'COMPLETED', DATE_SUB(NOW(), INTERVAL 26 HOUR));

INSERT INTO maintenance(id, equipment_id, created_by_user_id,
                        defect_description, repair_cost, status) VALUES
 (1, 5, 2, 'Замена тормозных колодок, протяжка спиц', 800, 'IN_PROGRESS'),
 (2,15, 2, 'Замена цепи, смазка',                     600, 'OPEN');