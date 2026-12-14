-- StudyFlow Schema Migration v2: Examination preparation tracking & backup filename metadata
ALTER TABLE examinations ADD COLUMN preparation_percent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE backup_history ADD COLUMN file_name TEXT NOT NULL DEFAULT '';
