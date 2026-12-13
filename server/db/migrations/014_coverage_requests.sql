-- Coverage requests from users asking for Wingman service in unserved cities
CREATE TABLE IF NOT EXISTS coverage_requests (
  id SERIAL PRIMARY KEY,
  city VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  role VARCHAR(50) DEFAULT 'driver',
  region VARCHAR(10) DEFAULT 'pk',
  notes TEXT,
  ip_address VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coverage_requests_city ON coverage_requests(city);
CREATE INDEX IF NOT EXISTS idx_coverage_requests_region ON coverage_requests(region);
CREATE INDEX IF NOT EXISTS idx_coverage_requests_created_at ON coverage_requests(created_at DESC);

