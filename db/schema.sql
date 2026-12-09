CREATE TABLE IF NOT EXISTS users (
 id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 email VARCHAR(190) NOT NULL,
 password_hash VARCHAR(255) NOT NULL,
 phone VARCHAR(20) DEFAULT NULL,
 address TEXT DEFAULT NULL,
 role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
 email_verified TINYINT(1) NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS auth_sessions (
 token_hash CHAR(64) NOT NULL PRIMARY KEY,
 user_id INT UNSIGNED NOT NULL,
 expires_at DATETIME NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_sessions_user (user_id), KEY idx_sessions_expiry (expires_at),
 CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS customer_orders (
 id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 order_number VARCHAR(80) NOT NULL,
 user_id INT UNSIGNED NOT NULL,
 total DECIMAL(12,2) NOT NULL,
 status VARCHAR(40) NOT NULL DEFAULT 'received',
 order_data JSON NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_customer_orders_number (order_number),
 KEY idx_customer_orders_user_date (user_id, created_at),
 CONSTRAINT fk_customer_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
