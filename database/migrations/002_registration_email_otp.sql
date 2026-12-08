-- Run this once on an existing Campus Resource Hub database.
USE campus_resource_hub;

CREATE TABLE IF NOT EXISTS registration_otps (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  otp_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_registration_otps_email_created (email, created_at),
  INDEX idx_registration_otps_expiry (expires_at)
) ENGINE=InnoDB;
