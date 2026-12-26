-- =============================================
-- Monthly Refills Table — DDL Migration & Seed
-- =============================================

CREATE TABLE IF NOT EXISTS monthly_refills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Available (100%)'
    CHECK (status IN ('Habis', 'Available (≦50%)', 'Available (100%)')),
  priority TEXT NOT NULL DEFAULT 'NEXT MONTH'
    CHECK (priority IN ('BUY', 'NEXT MONTH')),
  estimation NUMERIC,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for filtering & ordering
CREATE INDEX IF NOT EXISTS idx_monthly_refills_priority ON monthly_refills(priority);
CREATE INDEX IF NOT EXISTS idx_monthly_refills_status ON monthly_refills(status);
CREATE INDEX IF NOT EXISTS idx_monthly_refills_sort_order ON monthly_refills(sort_order ASC);

-- RLS Policies
ALTER TABLE monthly_refills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for monthly_refills" ON monthly_refills;
CREATE POLICY "Allow all for monthly_refills" ON monthly_refills
  FOR ALL USING (true) WITH CHECK (true);

-- Idempotent seed from 2027 "Montly Refill" Google Sheet (gid=142541508)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM monthly_refills LIMIT 1) THEN
    INSERT INTO monthly_refills (product_name, status, priority, estimation, sort_order) VALUES
      ('Minyak',            'Available (100%)', 'NEXT MONTH', 40000, 1),
      ('Beras',             'Available (≦50%)', 'BUY',        90000, 2),
      ('Garam',             'Available (100%)', 'NEXT MONTH', NULL,  3),
      ('Gula',              'Available (100%)', 'NEXT MONTH', NULL,  4),
      ('Lada',              'Available (100%)', 'NEXT MONTH', NULL,  5),
      ('Totole',            'Available (100%)', 'NEXT MONTH', NULL,  6),
      ('Kecap Manis',       'Available (100%)', 'NEXT MONTH', NULL,  7),
      ('Kecap Asin',        'Available (100%)', 'NEXT MONTH', NULL,  8),
      ('Minyak Wijen',      'Available (100%)', 'NEXT MONTH', NULL,  9),
      ('Saos Sambel',       'Available (100%)', 'NEXT MONTH', NULL,  10),
      ('Saos Tomat',        'Available (≦50%)', 'NEXT MONTH', 13000, 11),
      ('Saos Tiram',        'Available (100%)', 'NEXT MONTH', NULL,  12),
      ('Mayonise',          'Available (100%)', 'NEXT MONTH', 35000, 13),
      ('Keju',              'Available (100%)', 'NEXT MONTH', 20000, 14),
      ('Mentega',           'Available (100%)', 'NEXT MONTH', NULL,  15),
      ('Susu',              'Available (100%)', 'NEXT MONTH', 30000, 16),
      ('Yoghurt',           'Available (100%)', 'NEXT MONTH', 25000, 17),
      ('Sabun Cuci Piring', 'Available (100%)', 'NEXT MONTH', NULL,  18),
      ('Sabun Mandi',       'Available (100%)', 'NEXT MONTH', NULL,  19),
      ('Odol',              'Available (≦50%)', 'NEXT MONTH', NULL,  20),
      ('Vixal',             'Habis',            'BUY',        NULL,  21),
      ('Harpic',            'Available (100%)', 'NEXT MONTH', NULL,  22),
      ('Deterjen',          'Available (100%)', 'NEXT MONTH', NULL,  23),
      ('Wipol',             'Available (100%)', 'NEXT MONTH', NULL,  24),
      ('Mr. Muscle',        'Available (100%)', 'NEXT MONTH', NULL,  25),
      ('Kamper Toilet',     'Available (100%)', 'NEXT MONTH', NULL,  26),
      ('Spons Cuci Piring', 'Habis',            'BUY',        12000, 27),
      ('Magic Spons',       'Available (100%)', 'NEXT MONTH', NULL,  28),
      ('Kresek Sampah',     'Available (100%)', 'NEXT MONTH', 60000, 29),
      ('Kamper Lemari A',   'Available (≦50%)', 'NEXT MONTH', NULL,  30),
      ('Kamper Lemari S',   'Available (100%)', 'NEXT MONTH', 12000, 31),
      ('Pembalut',          'Available (100%)', 'NEXT MONTH', 30000, 32),
      ('Kapas',             'Available (100%)', 'NEXT MONTH', 16000, 33),
      ('Tooth Floss',       'Available (100%)', 'NEXT MONTH', 30000, 34),
      ('Masker',            'Available (100%)', 'NEXT MONTH', 32000, 35);
  END IF;
END $$;
