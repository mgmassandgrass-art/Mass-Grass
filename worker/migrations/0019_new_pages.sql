-- The rebuilt pages (Dec 2026): copies of the old pages saved from the admin's text editor would hide the new ones, so they
-- stop being served. Every saved version stays in site_file_versions.
UPDATE site_files SET published=NULL;
INSERT OR REPLACE INTO settings(k,v) VALUES('launch_0019','1');
