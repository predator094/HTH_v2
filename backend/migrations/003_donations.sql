-- Donations ("buy me a coffee") — one-time Razorpay tips, no auth.
-- Postgres (Neon). SQLAlchemy's create_all also creates this table; this file
-- documents the schema and lets it be applied standalone via psql.

CREATE TABLE IF NOT EXISTS donations (
    id          TEXT PRIMARY KEY,                 -- uuid4 str
    order_id    TEXT NOT NULL UNIQUE,             -- Razorpay order id
    payment_id  TEXT,                             -- set once paid
    amount      INTEGER NOT NULL,                 -- paise
    name        TEXT,                             -- optional, future supporters wall
    message     TEXT,
    status      TEXT NOT NULL DEFAULT 'created',  -- 'created' | 'paid'
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_donations_order_id ON donations(order_id);
CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status, created_at);
