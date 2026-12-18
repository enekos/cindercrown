CREATE TABLE leaderboard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_code TEXT NOT NULL,
  players_json TEXT NOT NULL,
  total_score INTEGER NOT NULL,
  ending_type TEXT NOT NULL CHECK (ending_type IN ('FELLOWSHIP', 'PACT', 'USURPER')),
  stages_cleared INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_leaderboard_score ON leaderboard (total_score DESC);

CREATE TABLE fallen_revenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stage_id INTEGER NOT NULL,
  hero_class INTEGER NOT NULL,
  player_name TEXT NOT NULL,
  corrupted_title TEXT NOT NULL,
  taunt_line TEXT NOT NULL,
  aggression_profile_json TEXT NOT NULL,
  flasks_carried INTEGER NOT NULL,
  times_slain INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_revenants_stage ON fallen_revenants (stage_id, times_slain, created_at DESC);
