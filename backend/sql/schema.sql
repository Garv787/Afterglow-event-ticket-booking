CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(100) NOT NULL,
 email VARCHAR(255) NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS categories (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(80) NOT NULL UNIQUE,
 slug VARCHAR(80) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), event_code VARCHAR(40) NOT NULL UNIQUE,
 name VARCHAR(180) NOT NULL, description TEXT NOT NULL DEFAULT '', venue VARCHAR(180) NOT NULL,
 category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
 event_date TIMESTAMPTZ NOT NULL, ticket_price NUMERIC(12,2) NOT NULL CHECK(ticket_price>=0),
 total_seats INTEGER NOT NULL CHECK(total_seats>=0), available_seats INTEGER NOT NULL CHECK(available_seats>=0 AND available_seats<=total_seats),
 image_url TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS bookings (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id),
 event_id UUID NOT NULL REFERENCES events(id), tickets INTEGER NOT NULL CHECK(tickets>=1),
 unit_price NUMERIC(12,2) NOT NULL CHECK(unit_price>=0), total_price NUMERIC(12,2) NOT NULL CHECK(total_price>=0),
 status VARCHAR(12) NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')),
 booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), cancelled_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user_date ON bookings(user_id,booked_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings(event_id);
INSERT INTO categories(name,slug) VALUES
 ('Concerts','concerts'),('Sports','sports'),('Theatre','theatre'),('Festivals','festivals'),('Comedy','comedy'),('Conferences','conferences')
ON CONFLICT(slug) DO NOTHING;
