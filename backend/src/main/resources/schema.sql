CREATE TABLE IF NOT EXISTS learners (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255),
    company VARCHAR(255),
    focus VARCHAR(255),
    focus_source TEXT,
    target_date DATE,
    weekly_goal INT NOT NULL,
    projects INT NOT NULL,
    token_version INT NOT NULL
);

CREATE TABLE IF NOT EXISTS leetcode_study (
    user_id BIGINT PRIMARY KEY,
    study_json LONGTEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES learners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS problems (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES learners(id) ON DELETE CASCADE,
    title VARCHAR(255),
    url TEXT,
    topic VARCHAR(255),
    pattern VARCHAR(255),
    difficulty VARCHAR(255),
    language VARCHAR(255),
    notes TEXT,
    approach TEXT,
    time_complexity VARCHAR(255),
    space_complexity VARCHAR(255),
    solved_on DATE,
    next_review DATE,
    stage INT NOT NULL,
    bookmarked BOOLEAN NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES learners(id) ON DELETE CASCADE,
    problem_id BIGINT NOT NULL,
    topic VARCHAR(255),
    outcome VARCHAR(255),
    study_day DATE,
    hints INT NOT NULL,
    confidence INT NOT NULL,
    seconds INT NOT NULL,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attempts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES learners(id) ON DELETE CASCADE,
    kind VARCHAR(255),
    topic VARCHAR(255),
    exercise VARCHAR(255),
    language VARCHAR(255),
    submission TEXT,
    study_day DATE,
    score INT NOT NULL,
    total INT NOT NULL,
    seconds INT NOT NULL,
    started TIMESTAMP(6),
    finished BOOLEAN NOT NULL
);

CREATE TABLE IF NOT EXISTS leetcode_profiles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    FOREIGN KEY (user_id) REFERENCES learners(id) ON DELETE CASCADE,
    leetcode_username VARCHAR(255),
    total_solved INT NOT NULL,
    easy_solved INT NOT NULL,
    medium_solved INT NOT NULL,
    hard_solved INT NOT NULL,
    synced TIMESTAMP(6)
);
