-- Run with: psql "$DATABASE_URL" -f sql/005_seed_centers.sql
-- Sample diagnostic centers so the "Assign" dropdown in the admin panel isn't empty.
-- Edit/replace these with your real branches.

INSERT INTO diagnostic_centers (name, branch, city) VALUES
  ('Akshata Diagnostics', 'Madhapur', 'Hyderabad'),
  ('Akshata Diagnostics', 'Kukatpally', 'Hyderabad'),
  ('CityScan Center', 'Banjara Hills', 'Hyderabad'),
  ('CityScan Center', 'Gachibowli', 'Hyderabad')
ON CONFLICT (name, branch) DO NOTHING;
