-- Run ONCE after `prisma migrate deploy`.
-- Makes audit_logs append-only at the database level, so even a compromised
-- application account cannot alter or delete audit history.
DELIMITER $$
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only';
END$$
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only';
END$$
DELIMITER ;

-- Recommended: use a dedicated DB user for the app with no TRUNCATE/DROP rights, e.g.
-- GRANT SELECT, INSERT, UPDATE, DELETE ON shailja_chiller.* TO 'chiller'@'%';
-- (audit triggers still block UPDATE/DELETE on audit_logs for this user)
