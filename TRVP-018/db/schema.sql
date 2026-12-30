CREATE DATABASE IF NOT EXISTS trvp_018 CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE trvp_018;

CREATE TABLE IF NOT EXISTS app_settings (
    id TINYINT PRIMARY KEY,
    max_teams SMALLINT UNSIGNED NOT NULL,
    CHECK (id = 1),
    CHECK (max_teams > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS specializations (
    id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS mentors (
    id CHAR(36) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    specialization_id INT UNSIGNED NOT NULL,
    CONSTRAINT fk_mentor_specialization FOREIGN KEY (specialization_id)
        REFERENCES specializations(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS teams (
    id CHAR(36) PRIMARY KEY,
    project_name VARCHAR(180) NOT NULL,
    specialization_id INT UNSIGNED NOT NULL,
    mentor_id CHAR(36) NOT NULL,
    INDEX idx_team_mentor (mentor_id),
    CONSTRAINT fk_team_specialization FOREIGN KEY (specialization_id)
        REFERENCES specializations(id) ON DELETE RESTRICT,
    CONSTRAINT fk_team_mentor FOREIGN KEY (mentor_id)
        REFERENCES mentors(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS team_members (
    team_id CHAR(36) NOT NULL,
    position SMALLINT UNSIGNED NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    PRIMARY KEY (team_id, position),
    CONSTRAINT fk_member_team FOREIGN KEY (team_id)
        REFERENCES teams(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO app_settings (id, max_teams) VALUES (1, 3);
INSERT IGNORE INTO specializations (id, name) VALUES
    (1, 'Информатика'), (2, 'Математика'), (3, 'Физика'),
    (4, 'Биология'), (5, 'Химия'), (6, 'Технология');
