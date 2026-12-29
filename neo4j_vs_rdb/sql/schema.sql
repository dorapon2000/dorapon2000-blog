DROP TABLE IF EXISTS follows;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT PRIMARY KEY,
  name VARCHAR(32) NOT NULL
);

CREATE TABLE follows (
  follower_id INT NOT NULL,
  followee_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);

LOAD DATA INFILE '/import/users.csv' INTO TABLE users
  FIELDS TERMINATED BY ',';

LOAD DATA INFILE '/import/follows.csv' INTO TABLE follows
  FIELDS TERMINATED BY ','
  (follower_id, followee_id, @created_at)
  SET created_at = REPLACE(@created_at, 'T', ' ');

-- フォローされる側からもたどれるようにする
CREATE INDEX idx_followee ON follows (followee_id, follower_id);

ANALYZE TABLE users, follows;
