-- Run with: psql "$DATABASE_URL" -f sql/003_seed_reference.sql

INSERT INTO body_parts (name, icon, color_class, sort_order) VALUES
  ('Brain',    'brain',   'd-lav',   1),
  ('Chest',    'chest',   'd-sky',   2),
  ('Spine',    'spine',   'd-gold',  3),
  ('Abdomen',  'abdomen', 'd-peach', 4),
  ('Joints',   'joints',  'd-rose',  5);

INSERT INTO concerns (name, icon, color_class, keywords, sort_order) VALUES
  ('Fever',        'thermometer', 'd-sky',   ARRAY['fever', 'dengue'],                     1),
  ('Diabetes',     'diabetes',    'd-peach', ARRAY['diabetes', 'hba1c'],                   2),
  ('Kidney',       'kidney',      'd-lav',   ARRAY['kidney'],                              3),
  ('Heart',        'heart',       'd-rose',  ARRAY['heart', 'cardiology', 'echocardiography'], 4),
  ('Liver',        'liver',       'd-mint',  ARRAY['liver'],                               5),
  ('Bone & Joint',  'bone',        'd-gold',  ARRAY['bone', 'joint', 'dexa'],               6),
  ('Pregnancy',    'pregnancy',   'd-sky',   ARRAY['pregnancy', 'prenatal'],               7);

INSERT INTO hero_slides (slug, illustration, eyebrow, title, subtitle, cta_label, cta_href, bg_class, accent_class, stats, sort_order, active) VALUES
  (
    'brand', 'brand', 'Trusted by 50,000+ patients',
    'Book your medical scan or lab test in minutes',
    'Verified NABL-certified labs, certified radiologists, and reports you can actually trust — delivered within 24 hours.',
    'Book a test', '/scans', 'bg-mint', 'text-teal-dark',
    '[{"value":"50,000+","label":"Tests booked"},{"value":"99.2%","label":"Reporting accuracy"},{"value":"4.9★","label":"Patient rating"}]',
    1, TRUE
  ),
  (
    'first-visit', 'offer', 'First visit offer',
    'Get ₹200 off your first booking',
    'Use code FIRST200 at checkout on any scan, test or package.',
    'Book a test', '/scans', 'bg-sky', 'text-primary',
    NULL, 2, TRUE
  ),
  (
    'full-body', 'package', 'Most booked package',
    'Complete Full Body Checkup at ₹2,499',
    '60+ parameters covering blood, liver, kidney, thyroid and diabetes screening.',
    'View package', '/packages', 'bg-gold-bg', 'text-gold',
    NULL, 3, TRUE
  ),
  (
    'home-collection', 'home', 'Skip the travel',
    'Free home sample collection on pathology tests',
    'A trained phlebotomist visits you at a time that works, across 50+ cities.',
    'Book a home visit', '/pathology', 'bg-lavender', 'text-primary',
    NULL, 4, TRUE
  );
