-- Apply this migration only if you imported the earlier backend schema
-- before department and semester were added to physical book listings.
ALTER TABLE book_listings
  ADD COLUMN department VARCHAR(120) NULL,
  ADD COLUMN semester VARCHAR(30) NULL;

ALTER TABLE reports
  MODIFY resource_id BIGINT UNSIGNED NULL,
  ADD COLUMN book_id BIGINT UNSIGNED NULL,
  ADD CONSTRAINT fk_reports_book FOREIGN KEY (book_id) REFERENCES book_listings(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS support_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  subject VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('open','resolved','closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_support_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_support_status (status,created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  notifications JSON NOT NULL,
  privacy JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
