-- =============================================================================
-- BunkOS Complete Production Supabase / PostgreSQL Schema & Initial Seed Data
-- Covers all 33 core tables across Batch A, Existing Operations, Batch B,
-- Batch C, and Control Plane (Multi-Tenant SaaS Admin).
-- All statements are idempotent (CREATE TABLE IF NOT EXISTS / ON CONFLICT DO NOTHING).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. MASTER & AUTH TABLES (Batch A)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS fuel_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  badge_variant TEXT NOT NULL DEFAULT 'petrol'
);

CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  dealer_name TEXT NOT NULL DEFAULT 'Vikramaditya Rao',
  status TEXT NOT NULL DEFAULT 'Active',
  operating_status TEXT NOT NULL DEFAULT 'Open',
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  dispenser_count INTEGER NOT NULL DEFAULT 0,
  nozzle_count INTEGER NOT NULL DEFAULT 0,
  tank_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  plane TEXT NOT NULL DEFAULT 'WEB',
  status TEXT NOT NULL DEFAULT 'Active',
  station_ids TEXT[] NOT NULL DEFAULT '{}',
  assigned_stations TEXT[] NOT NULL DEFAULT '{}',
  permissions TEXT[] NOT NULL DEFAULT '{}',
  avatar_url TEXT,
  last_active_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tanks (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  tank_number TEXT NOT NULL,
  name TEXT NOT NULL,
  capacity NUMERIC NOT NULL,
  fuel_type JSONB NOT NULL,
  operating_status TEXT NOT NULL DEFAULT 'Open',
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (station_id, tank_number)
);

CREATE TABLE IF NOT EXISTS dispensers (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  dispenser_number TEXT NOT NULL,
  name TEXT NOT NULL,
  make_model TEXT,
  operating_status TEXT NOT NULL DEFAULT 'Open',
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (station_id, dispenser_number)
);

CREATE TABLE IF NOT EXISTS nozzles (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  dispenser_id TEXT NOT NULL REFERENCES dispensers(id) ON DELETE CASCADE,
  tank_id TEXT REFERENCES tanks(id) ON DELETE SET NULL,
  nozzle_number TEXT NOT NULL,
  fuel_type JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (dispenser_id, nozzle_number)
);

-- -----------------------------------------------------------------------------
-- 2. CORE FUEL OPERATIONS & PRICING
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS shifts (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  shift_code TEXT NOT NULL,
  name TEXT NOT NULL,
  shift_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Scheduled',
  manager_id TEXT NOT NULL,
  attendant_ids TEXT[] NOT NULL DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS meter_readings (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  shift_id TEXT NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  dispenser_id TEXT NOT NULL,
  nozzle_id TEXT NOT NULL,
  reading_type TEXT NOT NULL,
  reading_value NUMERIC NOT NULL,
  pump_testing_litres NUMERIC NOT NULL DEFAULT 0,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  recorded_by TEXT NOT NULL,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  return_reason TEXT,
  status TEXT NOT NULL DEFAULT 'Draft',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_dispensing_records (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  shift_id TEXT NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  dispenser_id TEXT NOT NULL,
  nozzle_id TEXT NOT NULL,
  fuel_type JSONB NOT NULL,
  opening_meter_reading_id TEXT,
  closing_meter_reading_id TEXT,
  opening_reading_value NUMERIC,
  closing_reading_value NUMERIC,
  dispensed_quantity NUMERIC,
  pump_testing_litres NUMERIC NOT NULL DEFAULT 0,
  actual_dispensed_quantity NUMERIC,
  unit TEXT NOT NULL DEFAULT 'Litres',
  rate_per_unit NUMERIC,
  gross_amount NUMERIC,
  recorded_by TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'Draft',
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  notes TEXT,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_reconciliations (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  shift_id TEXT NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  expected_amount NUMERIC NOT NULL DEFAULT 0,
  recorded_amount NUMERIC NOT NULL DEFAULT 0,
  variance NUMERIC NOT NULL DEFAULT 0,
  payment_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  sales_record_ids TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Draft',
  recorded_by TEXT NOT NULL,
  reconciled_by TEXT,
  reconciled_at TIMESTAMPTZ,
  return_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_prices (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  fuel_type JSONB NOT NULL,
  unit TEXT NOT NULL DEFAULT 'Litres',
  current_price NUMERIC NOT NULL,
  previous_price NUMERIC NOT NULL,
  price_change NUMERIC NOT NULL DEFAULT 0,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL,
  updated_by_name TEXT NOT NULL,
  reference_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_price_revisions (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  fuel_type JSONB NOT NULL,
  unit TEXT NOT NULL DEFAULT 'Litres',
  old_price NUMERIC NOT NULL,
  new_price NUMERIC NOT NULL,
  change_amount NUMERIC NOT NULL,
  change_percent NUMERIC NOT NULL,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL,
  updated_by_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. INVENTORY, DIPS, DELIVERIES, LUBRICANTS, VARIANCES & QR SUBMISSIONS (Batch B)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dip_readings (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  tank_id TEXT NOT NULL REFERENCES tanks(id) ON DELETE CASCADE,
  tank_number TEXT NOT NULL,
  tank_name TEXT NOT NULL,
  fuel_type JSONB NOT NULL,
  reading_date TEXT NOT NULL,
  reading_type TEXT NOT NULL,
  dip_level_cm NUMERIC NOT NULL,
  water_level_mm NUMERIC NOT NULL DEFAULT 0,
  temperature_c NUMERIC,
  density_observed NUMERIC,
  measured_volume_litres NUMERIC NOT NULL,
  book_stock_litres NUMERIC NOT NULL DEFAULT 0,
  variance_litres NUMERIC NOT NULL DEFAULT 0,
  variance_percent NUMERIC NOT NULL DEFAULT 0,
  variance_status TEXT NOT NULL DEFAULT 'Normal',
  recorded_by TEXT NOT NULL,
  recorded_by_name TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  contact_person TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_receipts (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  supplier_name TEXT NOT NULL,
  supplier_code TEXT NOT NULL,
  delivery_number TEXT NOT NULL,
  tanker_number TEXT NOT NULL,
  driver_name TEXT,
  delivery_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  receiving_tank_id TEXT NOT NULL REFERENCES tanks(id),
  fuel_type JSONB NOT NULL,
  expected_quantity NUMERIC NOT NULL,
  received_quantity NUMERIC NOT NULL,
  unit TEXT NOT NULL DEFAULT 'Litres',
  variance NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Draft',
  received_by TEXT NOT NULL,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  returned_by TEXT,
  returned_at TIMESTAMPTZ,
  return_reason TEXT,
  discrepancy_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_inventory (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  tank_id TEXT NOT NULL UNIQUE REFERENCES tanks(id) ON DELETE CASCADE,
  fuel_type JSONB NOT NULL,
  opening_stock NUMERIC NOT NULL DEFAULT 0,
  fuel_received NUMERIC NOT NULL DEFAULT 0,
  fuel_dispensed NUMERIC NOT NULL DEFAULT 0,
  adjustments NUMERIC NOT NULL DEFAULT 0,
  closing_stock NUMERIC NOT NULL DEFAULT 0,
  tank_capacity NUMERIC NOT NULL DEFAULT 0,
  available_capacity NUMERIC NOT NULL DEFAULT 0,
  stock_level_percentage NUMERIC NOT NULL DEFAULT 0,
  stock_status TEXT NOT NULL DEFAULT 'Normal',
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  tank_id TEXT NOT NULL REFERENCES tanks(id) ON DELETE CASCADE,
  fuel_type JSONB NOT NULL,
  movement_type TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  unit TEXT NOT NULL DEFAULT 'Litres',
  reference_type TEXT,
  reference_id TEXT,
  reason TEXT,
  notes TEXT,
  recorded_by TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'Completed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_adjustments (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  tank_id TEXT NOT NULL REFERENCES tanks(id) ON DELETE CASCADE,
  fuel_type JSONB NOT NULL,
  adjustment_quantity NUMERIC NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending',
  requested_by TEXT NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_fuel_register (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  fuel_type JSONB NOT NULL,
  fuel_type_code TEXT NOT NULL,
  register_date TEXT NOT NULL,
  opening_stock NUMERIC NOT NULL DEFAULT 0,
  receipts_litres NUMERIC NOT NULL DEFAULT 0,
  total_available NUMERIC NOT NULL DEFAULT 0,
  meter_sales_litres NUMERIC NOT NULL DEFAULT 0,
  pump_testing_litres NUMERIC NOT NULL DEFAULT 0,
  actual_sales_litres NUMERIC NOT NULL DEFAULT 0,
  closing_stock NUMERIC NOT NULL DEFAULT 0,
  total_dip_stock NUMERIC NOT NULL DEFAULT 0,
  variation_litres NUMERIC NOT NULL DEFAULT 0,
  water_dip_mm NUMERIC NOT NULL DEFAULT 0,
  tank_dips JSONB NOT NULL DEFAULT '[]'::jsonb,
  pump_readings JSONB NOT NULL DEFAULT '[]'::jsonb,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (station_id, fuel_type_code, register_date)
);

-- Incremental column migrations for existing deployments
ALTER TABLE nozzles ADD COLUMN IF NOT EXISTS tank_id TEXT REFERENCES tanks(id) ON DELETE SET NULL;
ALTER TABLE meter_readings ADD COLUMN IF NOT EXISTS pump_testing_litres NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE fuel_dispensing_records ADD COLUMN IF NOT EXISTS pump_testing_litres NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE fuel_dispensing_records ADD COLUMN IF NOT EXISTS actual_dispensed_quantity NUMERIC;

CREATE TABLE IF NOT EXISTS lubricant_catalog (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  sub_category TEXT NOT NULL,
  grade_or_variant TEXT NOT NULL,
  base_type TEXT,
  vehicle_application TEXT NOT NULL,
  pack_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  default_pack_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lubricant_sales (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  shift_id TEXT NOT NULL,
  shift_code TEXT NOT NULL,
  sale_date TEXT NOT NULL,
  attendant_id TEXT NOT NULL,
  attendant_name TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  sub_category TEXT NOT NULL,
  grade_or_variant TEXT NOT NULL,
  pack_option_id TEXT NOT NULL,
  pack_label TEXT NOT NULL,
  unit_kind TEXT NOT NULL,
  unit_label TEXT NOT NULL,
  opening_qty NUMERIC NOT NULL,
  closing_qty NUMERIC NOT NULL,
  sold_qty NUMERIC NOT NULL,
  base_per_unit NUMERIC NOT NULL,
  base_unit TEXT NOT NULL,
  total_base_quantity NUMERIC NOT NULL,
  unit_rate NUMERIC NOT NULL,
  total_amount NUMERIC NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'Draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  manager_notes TEXT
);

CREATE TABLE IF NOT EXISTS customer_submissions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  station_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT NOT NULL,
  rating INTEGER,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'new'
);

CREATE TABLE IF NOT EXISTS variances (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_reference_id TEXT NOT NULL,
  shift_id TEXT,
  attendant_id TEXT,
  attendant_name TEXT,
  expected_value NUMERIC,
  actual_value NUMERIC,
  variance NUMERIC,
  unit TEXT,
  severity TEXT NOT NULL DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'OPEN',
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT
);

CREATE TABLE IF NOT EXISTS attendant_verifications (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  shift_id TEXT NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  attendant_id TEXT NOT NULL,
  attendant_name TEXT NOT NULL,
  type TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
  summary TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  has_variance BOOLEAN NOT NULL DEFAULT FALSE,
  variance_summary TEXT,
  notes TEXT,
  available_actions TEXT[] NOT NULL DEFAULT '{"VERIFY","RETURN"}'
);

-- -----------------------------------------------------------------------------
-- 4. BUNK ADMINISTRATION, GOVERNANCE, ALERTS & SETTINGS (Batch C)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS credit_customers (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  customer_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_type TEXT NOT NULL DEFAULT 'BUSINESS',
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  credit_limit NUMERIC NOT NULL DEFAULT 0,
  current_outstanding NUMERIC NOT NULL DEFAULT 0,
  available_credit NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS credit_transactions (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  station_id TEXT REFERENCES stations(id) ON DELETE SET NULL,
  customer_id TEXT NOT NULL REFERENCES credit_customers(id) ON DELETE CASCADE,
  transaction_number TEXT NOT NULL UNIQUE,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  description TEXT,
  fuel_type TEXT,
  quantity NUMERIC,
  unit TEXT,
  amount NUMERIC NOT NULL,
  transaction_type TEXT NOT NULL,
  reference_type TEXT,
  reference_id TEXT,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS credit_payments (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  customer_id TEXT NOT NULL REFERENCES credit_customers(id) ON DELETE CASCADE,
  payment_number TEXT NOT NULL UNIQUE,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  amount NUMERIC NOT NULL,
  payment_method TEXT NOT NULL,
  reference_number TEXT,
  notes TEXT,
  recorded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenance_records (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL,
  asset_id TEXT,
  asset_name TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'REPORTED',
  reported_by TEXT NOT NULL,
  reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_to TEXT,
  assigned_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  completion_notes TEXT,
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_documents (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  document_number TEXT,
  title TEXT NOT NULL,
  description TEXT,
  issuing_authority TEXT,
  issue_date TEXT,
  expiry_date TEXT,
  renewal_date TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  attachment_name TEXT,
  attachment_url TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  previous_version_id TEXT,
  uploaded_by TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  dealer_id TEXT NOT NULL DEFAULT 'dealer-01',
  station_id TEXT REFERENCES stations(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  performed_by TEXT NOT NULL,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  severity TEXT NOT NULL DEFAULT 'LOW'
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'INFO',
  status TEXT NOT NULL DEFAULT 'UNREAD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  station_id TEXT REFERENCES stations(id) ON DELETE CASCADE,
  recipient_roles TEXT[] NOT NULL DEFAULT '{}',
  action_url TEXT
);

CREATE TABLE IF NOT EXISTS organization_settings (
  dealer_id TEXT PRIMARY KEY,
  organization_name TEXT NOT NULL,
  contact_email TEXT,
  contact_phone TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  default_date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  default_currency TEXT NOT NULL DEFAULT 'INR',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS station_settings (
  station_id TEXT PRIMARY KEY REFERENCES stations(id) ON DELETE CASCADE,
  station_name TEXT NOT NULL,
  station_code TEXT NOT NULL,
  operating_status TEXT NOT NULL DEFAULT 'Active',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  contact_email TEXT,
  contact_phone TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  language TEXT NOT NULL DEFAULT 'en',
  notification_preferences JSONB NOT NULL DEFAULT '{"shiftVerification":true,"varianceAlerts":true,"lowStock":true,"deliveryDiscrepancies":true,"creditOverdue":true,"complianceExpiry":true,"maintenanceAlerts":true,"reconciliationPending":true}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. CONTROL PLANE (MULTI-TENANT SAAS PLATFORM ADMIN)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  subscription_plan TEXT NOT NULL DEFAULT 'Growth',
  subscription_status TEXT NOT NULL DEFAULT 'Active',
  subscription_renewal_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '365 days'),
  station_count INTEGER NOT NULL DEFAULT 0,
  user_count INTEGER NOT NULL DEFAULT 0,
  active_users_count INTEGER NOT NULL DEFAULT 0,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'India',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  enabled_features TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price_per_month NUMERIC NOT NULL DEFAULT 0,
  billing_interval TEXT NOT NULL DEFAULT 'MONTHLY',
  max_stations INTEGER NOT NULL DEFAULT 5,
  max_users INTEGER NOT NULL DEFAULT 25,
  status TEXT NOT NULL DEFAULT 'Active',
  features TEXT[] NOT NULL DEFAULT '{}',
  subscriber_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS organization_subscriptions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL,
  plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
  plan_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  amount NUMERIC NOT NULL DEFAULT 0,
  billing_interval TEXT NOT NULL DEFAULT 'MONTHLY',
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  renewal_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  current_stations_count INTEGER NOT NULL DEFAULT 0,
  max_stations INTEGER NOT NULL DEFAULT 5,
  current_users_count INTEGER NOT NULL DEFAULT 0,
  max_users INTEGER NOT NULL DEFAULT 25,
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS platform_features (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  global_status TEXT NOT NULL DEFAULT 'ENABLED',
  enabled_org_count INTEGER NOT NULL DEFAULT 0,
  tier_requirement TEXT NOT NULL DEFAULT 'Starter',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_feature_overrides (
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL,
  PRIMARY KEY (organization_id, feature_key)
);

CREATE TABLE IF NOT EXISTS support_issues (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL,
  station_id TEXT,
  station_name TEXT,
  reported_by TEXT NOT NULL,
  reported_by_email TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'GENERAL',
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'OPEN',
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  assigned_to TEXT,
  internal_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (Enabled across all tables; FastAPI uses service_role)
-- -----------------------------------------------------------------------------

ALTER TABLE fuel_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tanks ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispensers ENABLE ROW LEVEL SECURITY;
ALTER TABLE nozzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE meter_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuel_dispensing_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_reconciliations ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuel_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuel_price_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dip_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuel_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE fuel_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_fuel_register ENABLE ROW LEVEL SECURITY;
ALTER TABLE lubricant_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE lubricant_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE variances ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendant_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE station_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_feature_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_issues ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- INDEXES
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_tanks_station ON tanks(station_id);
CREATE INDEX IF NOT EXISTS idx_dispensers_station ON dispensers(station_id);
CREATE INDEX IF NOT EXISTS idx_nozzles_dispenser ON nozzles(dispenser_id);
CREATE INDEX IF NOT EXISTS idx_shifts_station_date ON shifts(station_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_meter_readings_shift ON meter_readings(shift_id, reading_type);
CREATE INDEX IF NOT EXISTS idx_dispensing_shift ON fuel_dispensing_records(shift_id);
CREATE INDEX IF NOT EXISTS idx_reconciliations_shift ON payment_reconciliations(shift_id);
CREATE INDEX IF NOT EXISTS idx_dip_readings_station_date ON dip_readings(station_id, reading_date);
CREATE INDEX IF NOT EXISTS idx_daily_fuel_register_station_date ON daily_fuel_register(station_id, register_date DESC);
CREATE INDEX IF NOT EXISTS idx_fuel_receipts_station ON fuel_receipts(station_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_tank ON inventory_movements(tank_id);
CREATE INDEX IF NOT EXISTS idx_lubricant_sales_station_date ON lubricant_sales(station_id, sale_date);
CREATE INDEX IF NOT EXISTS idx_variances_station_status ON variances(station_id, status);
CREATE INDEX IF NOT EXISTS idx_credit_tx_customer ON credit_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_station_status ON maintenance_records(station_id, status);
CREATE INDEX IF NOT EXISTS idx_compliance_station ON compliance_documents(station_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_dealer_time ON audit_logs(dealer_id, performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_station_status ON notifications(station_id, status);
CREATE INDEX IF NOT EXISTS idx_support_issues_org ON support_issues(organization_id, status);

-- =============================================================================
-- SEED DATA (Idempotent ON CONFLICT DO NOTHING)
-- Default password for all seeded demo users is: password123
-- =============================================================================

INSERT INTO fuel_types (id, name, code, badge_variant) VALUES
  ('ft-ms', 'MS (Petrol)', 'MS', 'petrol'),
  ('ft-hsd', 'HSD (High Speed Diesel)', 'HSD', 'diesel'),
  ('ft-xp95', 'XP95 (Premium Petrol)', 'XP95', 'premium'),
  ('ft-cng', 'CNG (Compressed Natural Gas)', 'CNG', 'cng'),
  ('ft-lpg', 'Auto LPG', 'LPG', 'lpg')
ON CONFLICT (id) DO NOTHING;

INSERT INTO stations (id, name, code, dealer_id, dealer_name, status, operating_status, address, city, state, postal_code, phone, email, timezone, dispenser_count, nozzle_count, tank_count) VALUES
  ('stn-01', 'Highway Super Fuels', 'STN-HYD-04', 'dealer-01', 'Vikramaditya Rao', 'Active', 'Open', 'Plot 14, NH 44, Medchal Highway', 'Hyderabad', 'Telangana', '500072', '+91 98490 12345', 'manager.hyd04@highwayfuels.com', 'Asia/Kolkata', 2, 6, 4),
  ('stn-02', 'City Center Auto Care', 'STN-BLR-09', 'dealer-01', 'Vikramaditya Rao', 'Active', 'Open', '42 MG Road, Ashok Nagar', 'Bengaluru', 'Karnataka', '560001', '+91 98801 54321', 'blr09.ops@highwayfuels.com', 'Asia/Kolkata', 1, 2, 3),
  ('stn-03', 'Expressway Fuel Hub', 'STN-PUN-02', 'dealer-01', 'Vikramaditya Rao', 'Active', 'Open', 'Sector 29, Mumbai-Pune Bypass Road', 'Pune', 'Maharashtra', '411038', '+91 97654 87654', 'pune02.bunk@highwayfuels.com', 'Asia/Kolkata', 0, 0, 0),
  ('stn-04', 'Metro Junction Bunk', 'STN-MAA-11', 'dealer-01', 'Vikramaditya Rao', 'Active', 'Open', 'Survey 112, Old Mahabalipuram Road (OMR), Perungudi', 'Chennai', 'Tamil Nadu', '600096', '+91 94440 98765', 'omr.chennai@highwayfuels.com', 'Asia/Kolkata', 0, 0, 0),
  ('stn-05', 'Ring Road Petro Station', 'STN-DEL-07', 'dealer-01', 'Vikramaditya Rao', 'Inactive', 'Closed', 'Block C-2, Outer Ring Road, Naraina Industrial Area', 'New Delhi', 'Delhi', '110028', '+91 98110 77889', 'del07@highwayfuels.com', 'Asia/Kolkata', 0, 0, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, dealer_id, name, full_name, email, phone, password_hash, role, plane, status, station_ids, assigned_stations, permissions) VALUES
  ('usr-dealer-01', 'dealer-01', 'Vikramaditya Rao', 'Vikramaditya Rao', 'dealer@highwayfuels.com', '+91 98765 43210', 'pbkdf2_sha256$bunkos_seed_salt_v1$ae5dc140695bd545b0e3dc8172d5d16e65ea8e6d52b4866e25fa6d58fb928e80', 'DEALER_OWNER', 'WEB', 'Active', '{}', '{"stn-01","stn-02","stn-03","stn-04","stn-05"}', '{"station:read","station:write","fuel:read","meter:read","reconciliation:approve","credit:manage","compliance:upload"}'),
  ('usr-manager-01', 'dealer-01', 'Rajesh Kumar', 'Rajesh Kumar', 'manager@highwayfuels.com', '+91 98480 12345', 'pbkdf2_sha256$bunkos_seed_salt_v1$ae5dc140695bd545b0e3dc8172d5d16e65ea8e6d52b4866e25fa6d58fb928e80', 'STATION_MANAGER', 'WEB', 'Active', '{"stn-01"}', '{"stn-01"}', '{"station:read","fuel:read","fuel:dip_entry","meter:read","meter:submit","reconciliation:approve","credit:manage","compliance:upload"}'),
  ('usr-attendant-01', 'dealer-01', 'Ramesh Kannan', 'Ramesh Kannan', 'attendant@highwayfuels.com', '+91 91234 56789', 'pbkdf2_sha256$bunkos_seed_salt_v1$ae5dc140695bd545b0e3dc8172d5d16e65ea8e6d52b4866e25fa6d58fb928e80', 'PUMP_OPERATOR', 'WEB', 'Active', '{"stn-01"}', '{"stn-01"}', '{"fuel:read","meter:read","meter:submit"}'),
  ('usr-admin-01', 'dealer-01', 'Aditi Sharma', 'Aditi Sharma', 'admin@bunkos.com', '+91 99999 88888', 'pbkdf2_sha256$bunkos_seed_salt_v1$ae5dc140695bd545b0e3dc8172d5d16e65ea8e6d52b4866e25fa6d58fb928e80', 'SUPER_ADMIN', 'CONTROL', 'Active', '{}', '{}', '{"station:read","station:write","fuel:read","fuel:dip_entry","meter:read","meter:submit","reconciliation:approve","credit:manage","compliance:upload","system:admin","support:read"}'),
  ('usr-mgr-02', 'dealer-01', 'Ananya Deshmukh', 'Ananya Deshmukh', 'ananya.d@highwayfuels.com', '+91 98230 45678', 'pbkdf2_sha256$bunkos_seed_salt_v1$ae5dc140695bd545b0e3dc8172d5d16e65ea8e6d52b4866e25fa6d58fb928e80', 'STATION_MANAGER', 'WEB', 'Active', '{"stn-02","stn-03"}', '{"stn-02","stn-03"}', '{"station:read","fuel:read","fuel:dip_entry","meter:read","meter:submit","reconciliation:approve","credit:manage","compliance:upload"}'),
  ('usr-op-02', 'dealer-01', 'Suresh Verma', 'Suresh Verma', 'suresh.v@highwayfuels.com', '+91 98711 22334', 'pbkdf2_sha256$bunkos_seed_salt_v1$ae5dc140695bd545b0e3dc8172d5d16e65ea8e6d52b4866e25fa6d58fb928e80', 'PUMP_OPERATOR', 'WEB', 'Active', '{"stn-01"}', '{"stn-01"}', '{"fuel:read","meter:read","meter:submit"}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO tanks (id, station_id, tank_number, name, capacity, fuel_type, operating_status, status) VALUES
  ('tnk-01-01', 'stn-01', 'TK-01', 'Underground Tank 01 (MS Petrol)', 20000, '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'Open', 'Active'),
  ('tnk-01-02', 'stn-01', 'TK-02', 'Underground Tank 02 (HSD Diesel - Primary)', 25000, '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Open', 'Active'),
  ('tnk-01-03', 'stn-01', 'TK-03', 'Underground Tank 03 (XP95 Premium Petrol)', 15000, '{"id":"ft-xp95","name":"XP95 (Premium Petrol)","code":"XP95","badgeVariant":"premium"}'::jsonb, 'Open', 'Active'),
  ('tnk-01-04', 'stn-01', 'TK-04', 'Underground Tank 04 (HSD Diesel - Commercial Bay)', 20000, '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Open', 'Active'),
  ('tnk-02-01', 'stn-02', 'TK-01', 'Underground Tank 01 (MS Petrol)', 15000, '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'Open', 'Active'),
  ('tnk-02-02', 'stn-02', 'TK-02', 'Underground Tank 02 (HSD Diesel)', 20000, '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Open', 'Active'),
  ('tnk-02-03', 'stn-02', 'TK-03', 'Underground Tank 03 (XP95 Premium Petrol)', 10000, '{"id":"ft-xp95","name":"XP95 (Premium Petrol)","code":"XP95","badgeVariant":"premium"}'::jsonb, 'Open', 'Active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO dispensers (id, station_id, dispenser_number, name, make_model, operating_status, status) VALUES
  ('dsp-01-01', 'stn-01', 'D-01', 'Dispenser 01 (Bay A - 2W/4W)', 'Tokheim Quantium 510 MPD', 'Open', 'Active'),
  ('dsp-01-02', 'stn-01', 'D-02', 'Dispenser 02 (Bay B - Commercial Diesel)', 'Gilbarco Encore 700S', 'Open', 'Active'),
  ('dsp-02-01', 'stn-02', 'D-01', 'Dispenser 01 (City Bay)', 'Tokheim Quantium 410', 'Open', 'Active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO nozzles (id, station_id, dispenser_id, tank_id, nozzle_number, fuel_type, status) VALUES
  ('nz-01-01-01', 'stn-01', 'dsp-01-01', 'tnk-01-01', 'N-01', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'Active'),
  ('nz-01-01-02', 'stn-01', 'dsp-01-01', 'tnk-01-02', 'N-02', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Active'),
  ('nz-01-01-03', 'stn-01', 'dsp-01-01', 'tnk-01-03', 'N-03', '{"id":"ft-xp95","name":"XP95 (Premium Petrol)","code":"XP95","badgeVariant":"premium"}'::jsonb, 'Active'),
  ('nz-01-01-04', 'stn-01', 'dsp-01-01', 'tnk-01-01', 'N-04', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'Active'),
  ('nz-01-02-01', 'stn-01', 'dsp-01-02', 'tnk-01-04', 'N-01', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Active'),
  ('nz-01-02-02', 'stn-01', 'dsp-01-02', 'tnk-01-04', 'N-02', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Active'),
  ('nz-02-01-01', 'stn-02', 'dsp-02-01', 'tnk-02-01', 'N-01', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'Active'),
  ('nz-02-01-02', 'stn-02', 'dsp-02-01', 'tnk-02-02', 'N-02', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Active')
ON CONFLICT (id) DO NOTHING;

-- Backfill tank links on existing seeded nozzles
UPDATE nozzles SET tank_id = 'tnk-01-01' WHERE id IN ('nz-01-01-01', 'nz-01-01-04') AND tank_id IS NULL;
UPDATE nozzles SET tank_id = 'tnk-01-02' WHERE id = 'nz-01-01-02' AND tank_id IS NULL;
UPDATE nozzles SET tank_id = 'tnk-01-03' WHERE id = 'nz-01-01-03' AND tank_id IS NULL;
UPDATE nozzles SET tank_id = 'tnk-01-04' WHERE id IN ('nz-01-02-01', 'nz-01-02-02') AND tank_id IS NULL;
UPDATE nozzles SET tank_id = 'tnk-02-01' WHERE id = 'nz-02-01-01' AND tank_id IS NULL;
UPDATE nozzles SET tank_id = 'tnk-02-02' WHERE id = 'nz-02-01-02' AND tank_id IS NULL;

INSERT INTO shifts (id, station_id, shift_code, name, shift_date, start_time, end_time, status, manager_id, attendant_ids, notes) VALUES
  ('sh-01', 'stn-01', 'SH-20260930-M1', 'Morning Forecourt Shift', CURRENT_DATE::text, '06:00', '14:00', 'Open', 'usr-manager-01', '{"usr-attendant-01","usr-op-02"}', 'Active morning forecourt shift.'),
  ('sh-02', 'stn-01', 'SH-20260930-E1', 'Evening Forecourt Shift', CURRENT_DATE::text, '14:00', '22:00', 'Scheduled', 'usr-manager-01', '{"usr-attendant-01"}', 'Scheduled evening shift.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO fuel_prices (id, station_id, fuel_type, unit, current_price, previous_price, price_change, updated_by, updated_by_name, reference_note) VALUES
  ('fp-stn-01-ft-ms', 'stn-01', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'Litres', 96.72, 96.72, 0, 'usr-manager-01', 'Rajesh Kumar', 'Initial station rate'),
  ('fp-stn-01-ft-hsd', 'stn-01', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'Litres', 89.62, 89.62, 0, 'usr-manager-01', 'Rajesh Kumar', 'Initial station rate'),
  ('fp-stn-01-ft-xp95', 'stn-01', '{"id":"ft-xp95","name":"XP95 (Premium Petrol)","code":"XP95","badgeVariant":"premium"}'::jsonb, 'Litres', 104.50, 104.50, 0, 'usr-manager-01', 'Rajesh Kumar', 'Initial station rate')
ON CONFLICT (id) DO NOTHING;

INSERT INTO suppliers (id, dealer_id, name, code, contact_person, phone, email, address, city, state, postal_code, status) VALUES
  ('sup-01', 'dealer-01', 'Indian Oil Corporation Ltd (IOCL Terminal)', 'SUP-IOCL-01', 'Ramesh Sharma', '+91 98490 11223', 'supply.hyd@iocl.co.in', 'Plot 10, Bulk Petroleum Depot, Sanathnagar Industrial Area', 'Hyderabad', 'Telangana', '500018', 'Active'),
  ('sup-02', 'dealer-01', 'Bharat Petroleum Corp Ltd (BPCL Installation)', 'SUP-BPCL-02', 'Anita Kulkarni', '+91 98800 22334', 'blr.ops@bharatpetroleum.in', 'Whitefield-Hoskote Road, Devangonthi Petroleum Depot', 'Bengaluru', 'Karnataka', '560067', 'Active'),
  ('sup-03', 'dealer-01', 'Hindustan Petroleum Corp Ltd (HPCL Loni)', 'SUP-HPCL-03', 'Vikram Patil', '+91 97650 33445', 'loni.supply@hpcl.co.in', 'Pune-Solapur Highway, Loni Kalbhor Bulk Depot', 'Pune', 'Maharashtra', '412201', 'Active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lubricant_catalog (id, name, category, sub_category, grade_or_variant, vehicle_application, default_pack_id, pack_options) VALUES
  ('lub-4t-10w30', '2-Wheeler Engine Oil (4T) 10W-30', 'Engine Oils', '2-Wheeler Engine Oil (4T)', '10W-30', 'Bikes & Scooters', 'pack-900ml', '[{"id":"pack-800ml","label":"800ml Bottle","unitKind":"bottles","unitLabel":"Bottles","netQuantity":800,"netUnit":"ml","baseQuantity":800,"baseUnit":"ml","defaultRate":340},{"id":"pack-900ml","label":"900ml Bottle","unitKind":"bottles","unitLabel":"Bottles","netQuantity":900,"netUnit":"ml","baseQuantity":900,"baseUnit":"ml","defaultRate":380},{"id":"pack-1l","label":"1L Bottle","unitKind":"bottles","unitLabel":"Bottles","netQuantity":1,"netUnit":"L","baseQuantity":1000,"baseUnit":"ml","defaultRate":420},{"id":"loose-ml","label":"Loose (ml)","unitKind":"ml","unitLabel":"ml","netQuantity":1,"netUnit":"ml","baseQuantity":1,"baseUnit":"ml","defaultRate":0.42}]'::jsonb),
  ('lub-2t-20ml', '2T Engine Oil (20ml Pouch)', 'Engine Oils', '2T Engine Oil', '20ml Pouch', 'Older 2-Stroke Autos & Bikes', 'pouch-20ml', '[{"id":"pouch-20ml","label":"20ml Pouch (Packet)","unitKind":"packets","unitLabel":"Packets","netQuantity":20,"netUnit":"ml","baseQuantity":20,"baseUnit":"ml","defaultRate":12},{"id":"loose-ml","label":"Loose (ml)","unitKind":"ml","unitLabel":"ml","netQuantity":1,"netUnit":"ml","baseQuantity":1,"baseUnit":"ml","defaultRate":0.6}]'::jsonb),
  ('lub-gear-ep90', 'Manual Gear Oil EP-90', 'Gear & Transmission Fluids', 'Manual Gear Oil', 'EP-90', 'Manual Gearboxes & Differentials', 'pack-1l', '[{"id":"pack-500ml","label":"500ml Bottle","unitKind":"bottles","unitLabel":"Bottles","netQuantity":500,"netUnit":"ml","baseQuantity":500,"baseUnit":"ml","defaultRate":210},{"id":"pack-1l","label":"1L Bottle","unitKind":"bottles","unitLabel":"Bottles","netQuantity":1,"netUnit":"L","baseQuantity":1000,"baseUnit":"ml","defaultRate":390},{"id":"pack-5l","label":"5L Can","unitKind":"cans","unitLabel":"Cans","netQuantity":5,"netUnit":"L","baseQuantity":5000,"baseUnit":"ml","defaultRate":1850},{"id":"loose-ml","label":"Loose (ml)","unitKind":"ml","unitLabel":"ml","netQuantity":1,"netUnit":"ml","baseQuantity":1,"baseUnit":"ml","defaultRate":0.39}]'::jsonb),
  ('lub-grease-ap3', 'Automotive Multi-Purpose Grease AP3', 'Grease', 'Multi-Purpose Grease', 'AP3', 'Wheel Bearings, Chassis & Joints', 'jar-500g', '[{"id":"jar-100g","label":"100g Jar","unitKind":"jars","unitLabel":"Jars","netQuantity":100,"netUnit":"g","baseQuantity":100,"baseUnit":"g","defaultRate":65},{"id":"jar-500g","label":"500g Jar","unitKind":"jars","unitLabel":"Jars","netQuantity":500,"netUnit":"g","baseQuantity":500,"baseUnit":"g","defaultRate":245}]'::jsonb),
  ('lub-def-adblue', 'DEF / AdBlue (Diesel Exhaust Fluid)', 'Emission & Maintenance Fluids', 'DEF / AdBlue', 'ISO 22241 (BS6)', 'BS6 Diesel Trucks, Buses & Cars', 'can-10l', '[{"id":"can-5l","label":"5L Can","unitKind":"cans","unitLabel":"Cans","netQuantity":5,"netUnit":"L","baseQuantity":5000,"baseUnit":"ml","defaultRate":420},{"id":"can-10l","label":"10L Can","unitKind":"cans","unitLabel":"Cans","netQuantity":10,"netUnit":"L","baseQuantity":10000,"baseUnit":"ml","defaultRate":780},{"id":"can-20l","label":"20L Can","unitKind":"cans","unitLabel":"Cans","netQuantity":20,"netUnit":"L","baseQuantity":20000,"baseUnit":"ml","defaultRate":1450},{"id":"loose-ml","label":"Loose (ml)","unitKind":"ml","unitLabel":"ml","netQuantity":1,"netUnit":"ml","baseQuantity":1,"baseUnit":"ml","defaultRate":0.08}]'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO organizations (id, name, legal_name, contact_person, email, phone, status, subscription_plan, subscription_status, station_count, user_count, active_users_count, address, city, state, country, enabled_features) VALUES
  ('dealer-01', 'Highway Super Fuels Group', 'Highway Super Fuels Pvt. Ltd.', 'Vikramaditya Rao', 'dealer@highwayfuels.com', '+91 98765 43210', 'Active', 'Growth', 'Active', 5, 6, 6, 'Plot 14, NH 44, Medchal Highway', 'Hyderabad', 'Telangana', 'India', '{"shifts","meter_readings","lubricants","dip_readings","deliveries","credit"}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO subscription_plans (id, name, code, description, price_per_month, billing_interval, max_stations, max_users, status, features, subscriber_count) VALUES
  ('plan-starter', 'Starter', 'starter', 'Single station forecourt & shift management', 2999, 'MONTHLY', 1, 15, 'Active', '{"shifts","meter_readings","lubricants","qr_feedback"}', 0),
  ('plan-growth', 'Growth', 'growth', 'Multi-station operations, inventory, dips & reconciliation', 7999, 'MONTHLY', 10, 100, 'Active', '{"shifts","meter_readings","lubricants","dip_readings","deliveries","credit","qr_feedback"}', 1),
  ('plan-enterprise', 'Enterprise', 'enterprise', 'Unlimited stations, compliance, audit logs & priority support', 19999, 'MONTHLY', 100, 1000, 'Active', '{"all"}', 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO organization_settings (dealer_id, organization_name, contact_email, contact_phone) VALUES
  ('dealer-01', 'Highway Super Fuels Group', 'dealer@highwayfuels.com', '+91 98765 43210')
ON CONFLICT (dealer_id) DO NOTHING;

INSERT INTO station_settings (station_id, station_name, station_code, operating_status, contact_email, contact_phone) VALUES
  ('stn-01', 'Highway Super Fuels', 'STN-HYD-04', 'Active', 'manager.hyd04@highwayfuels.com', '+91 98490 12345'),
  ('stn-02', 'City Center Auto Care', 'STN-BLR-09', 'Active', 'blr09.ops@highwayfuels.com', '+91 98801 54321')
ON CONFLICT (station_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- SAMPLE OPERATIONAL, GOVERNANCE & CONTROL PLANE SEED DATA
-- -----------------------------------------------------------------------------

INSERT INTO meter_readings (id, station_id, shift_id, dispenser_id, nozzle_id, reading_type, reading_value, recorded_by, status, notes) VALUES
  ('mr-01-open-01', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-01', 'OPENING', 48920.45, 'usr-attendant-01', 'Verified', 'Shift A opening meter reading'),
  ('mr-01-open-02', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-02', 'OPENING', 124500.10, 'usr-attendant-01', 'Verified', 'Shift A opening meter reading'),
  ('mr-01-open-03', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-03', 'OPENING', 31200.00, 'usr-attendant-01', 'Verified', 'Shift A opening meter reading'),
  ('mr-01-close-01', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-01', 'CLOSING', 49450.80, 'usr-attendant-01', 'Submitted', 'Mid-shift closing capture'),
  ('mr-01-close-02', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-02', 'CLOSING', 125820.50, 'usr-attendant-01', 'Submitted', 'Mid-shift closing capture')
ON CONFLICT (id) DO NOTHING;

INSERT INTO fuel_dispensing_records (id, station_id, shift_id, dispenser_id, nozzle_id, fuel_type, opening_meter_reading_id, closing_meter_reading_id, opening_reading_value, closing_reading_value, dispensed_quantity, unit, rate_per_unit, gross_amount, recorded_by, status, notes) VALUES
  ('fdr-01-01', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-01', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'mr-01-open-01', 'mr-01-close-01', 48920.45, 49450.80, 530.35, 'Litres', 96.72, 51295.45, 'usr-attendant-01', 'Submitted', 'Morning Bay A MS sales'),
  ('fdr-01-02', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-02', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'mr-01-open-02', 'mr-01-close-02', 124500.10, 125820.50, 1320.40, 'Litres', 89.62, 118334.25, 'usr-attendant-01', 'Submitted', 'Morning Bay A HSD sales'),
  ('fdr-01-03', 'stn-01', 'sh-01', 'dsp-01-01', 'nz-01-01-03', '{"id":"ft-xp95","name":"XP95 (Premium Petrol)","code":"XP95","badgeVariant":"premium"}'::jsonb, 'mr-01-open-03', NULL, 31200.00, 31480.00, 280.00, 'Litres', 104.50, 29260.00, 'usr-op-02', 'Reviewed', 'XP95 forecourt sales')
ON CONFLICT (id) DO NOTHING;

INSERT INTO payment_reconciliations (id, station_id, shift_id, expected_amount, recorded_amount, variance, payment_breakdown, status, recorded_by, notes) VALUES
  ('pr-01', 'stn-01', 'sh-01', 198889.70, 198600.00, -289.70, '[{"method":"CASH","amount":94500},{"method":"UPI","amount":68400},{"method":"CARD","amount":35700}]'::jsonb, 'Submitted', 'usr-attendant-01', 'Shift A collection handover submitted for manager verification')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lubricant_sales (id, station_id, shift_id, shift_code, sale_date, attendant_id, attendant_name, product_id, product_name, category, sub_category, grade_or_variant, pack_option_id, pack_label, unit_kind, unit_label, opening_qty, closing_qty, sold_qty, base_per_unit, base_unit, total_base_quantity, unit_rate, total_amount, notes, status, submitted_at) VALUES
  ('lub-sale-seed-01', 'stn-01', 'sh-01', 'SH-20260930-M1', CURRENT_DATE::text, 'usr-attendant-01', 'Ramesh Kannan', 'lub-4t-10w30', '2-Wheeler Engine Oil (4T) 10W-30', 'Engine Oils', '2-Wheeler Engine Oil (4T)', '10W-30', 'pack-900ml', '900ml Bottle', 'bottles', 'Bottles', 12, 5, 7, 900, 'ml', 6300, 380, 2660, 'Forecourt 2W rack sales', 'Submitted', NOW() - INTERVAL '1 hour'),
  ('lub-sale-seed-02', 'stn-01', 'sh-01', 'SH-20260930-M1', CURRENT_DATE::text, 'usr-attendant-01', 'Ramesh Kannan', 'lub-2t-20ml', '2T Engine Oil (20ml Pouch)', 'Engine Oils', '2T Engine Oil', '20ml Pouch', 'pouch-20ml', '20ml Pouch (Packet)', 'packets', 'Packets', 50, 20, 30, 20, 'ml', 600, 12, 360, '2-stroke auto drivers', 'Submitted', NOW() - INTERVAL '1 hour'),
  ('lub-sale-seed-03', 'stn-01', 'sh-01', 'SH-20260930-M1', CURRENT_DATE::text, 'usr-attendant-01', 'Ramesh Kannan', 'lub-gear-ep90', 'Manual Gear Oil EP-90', 'Gear & Transmission Fluids', 'Manual Gear Oil', 'EP-90', 'pack-1l', '1L Bottle', 'bottles', 'Bottles', 10, 7, 3, 1000, 'ml', 3000, 390, 1170, NULL, 'Draft', NULL),
  ('lub-sale-seed-04', 'stn-01', 'sh-01', 'SH-20260930-M1', CURRENT_DATE::text, 'usr-attendant-01', 'Ramesh Kannan', 'lub-def-adblue', 'DEF / AdBlue (Diesel Exhaust Fluid)', 'Emission & Maintenance Fluids', 'DEF / AdBlue', 'ISO 22241 (BS6)', 'can-10l', '10L Can', 'cans', 'Cans', 10, 6, 4, 10000, 'ml', 40000, 780, 3120, 'BS6 highway fleet trucks', 'Verified', NOW() - INTERVAL '2 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO dip_readings (id, station_id, tank_id, tank_number, tank_name, fuel_type, reading_date, reading_type, dip_level_cm, water_level_mm, temperature_c, density_observed, measured_volume_litres, book_stock_litres, variance_litres, variance_percent, variance_status, recorded_by, recorded_by_name, notes) VALUES
  ('dip-01-01', 'stn-01', 'tnk-01-01', 'TK-01', 'Underground Tank 01 (MS Petrol)', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, CURRENT_DATE::text, 'OPENING', 150.0, 0, 28.4, 742.5, 11960, 12000, -40, -0.33, 'Normal', 'usr-manager-01', 'Rajesh Kumar', 'Morning tank dip within normal thermal range'),
  ('dip-01-02', 'stn-01', 'tnk-01-02', 'TK-02', 'Underground Tank 02 (HSD Diesel - Primary)', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, CURRENT_DATE::text, 'OPENING', 148.5, 2, 27.9, 831.2, 14850, 15000, -150, -1.00, 'Warning', 'usr-manager-01', 'Rajesh Kumar', 'Minor water trace checked; within alarm tolerance'),
  ('dip-01-03', 'stn-01', 'tnk-01-03', 'TK-03', 'Underground Tank 03 (XP95 Premium Petrol)', '{"id":"ft-xp95","name":"XP95 (Premium Petrol)","code":"XP95","badgeVariant":"premium"}'::jsonb, CURRENT_DATE::text, 'OPENING', 150.0, 0, 28.1, 748.0, 9015, 9000, 15, 0.17, 'Normal', 'usr-manager-01', 'Rajesh Kumar', 'XP95 stock verified')
ON CONFLICT (id) DO NOTHING;

INSERT INTO fuel_receipts (id, station_id, supplier_id, supplier_name, supplier_code, delivery_number, tanker_number, driver_name, delivery_date, receiving_tank_id, fuel_type, expected_quantity, received_quantity, unit, variance, status, received_by, verified_by, verified_at, notes) VALUES
  ('fr-01-01', 'stn-01', 'sup-01', 'Indian Oil Corporation Ltd (IOCL Terminal)', 'SUP-IOCL-01', 'DEL-IOCL-8841', 'TS-09-UB-4521', 'Mahesh Yadav', NOW() - INTERVAL '1 day', 'tnk-01-02', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 12000, 11985, 'Litres', -15, 'Verified', 'usr-manager-01', 'usr-manager-01', NOW() - INTERVAL '22 hours', 'Decantation complete & density verified'),
  ('fr-01-02', 'stn-01', 'sup-01', 'Indian Oil Corporation Ltd (IOCL Terminal)', 'SUP-IOCL-01', 'DEL-IOCL-8904', 'TS-08-UA-7712', 'Kiran Reddy', NOW() - INTERVAL '3 hours', 'tnk-01-01', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 10000, 9980, 'Litres', -20, 'Under Verification', 'usr-manager-01', NULL, NULL, 'Morning MS tanker decanted; awaiting final verification')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory_movements (id, station_id, tank_id, fuel_type, movement_type, quantity, unit, reference_type, reference_id, reason, notes, recorded_by, recorded_at, status) VALUES
  ('mov-seed-01', 'stn-01', 'tnk-01-02', '{"id":"ft-hsd","name":"HSD (High Speed Diesel)","code":"HSD","badgeVariant":"diesel"}'::jsonb, 'RECEIPT', 11985, 'Litres', 'FUEL_RECEIPT', 'fr-01-01', 'Verified tanker delivery DEL-IOCL-8841', 'Tanker TS-09-UB-4521', 'usr-manager-01', NOW() - INTERVAL '22 hours', 'Completed'),
  ('mov-seed-02', 'stn-01', 'tnk-01-01', '{"id":"ft-ms","name":"MS (Petrol)","code":"MS","badgeVariant":"petrol"}'::jsonb, 'DISPENSING', -530.35, 'Litres', 'SHIFT', 'sh-01', 'Morning Forecourt Shift nozzle sales', 'Bay A MS dispensing', 'usr-attendant-01', NOW() - INTERVAL '1 hour', 'Completed')
ON CONFLICT (id) DO NOTHING;

INSERT INTO attendant_verifications (id, station_id, shift_id, attendant_id, attendant_name, type, submitted_at, status, summary, reference_id, has_variance, variance_summary, available_actions) VALUES
  ('ver-001', 'stn-01', 'sh-01', 'usr-attendant-01', 'Ramesh Kannan', 'METER_READING', NOW() - INTERVAL '45 minutes', 'PENDING_VERIFICATION', 'Closing Meter Readings — Dispenser 01 (MS & HSD)', 'mr-01-close-01', FALSE, NULL, '{"VERIFY","RETURN"}'),
  ('ver-002', 'stn-01', 'sh-01', 'usr-attendant-01', 'Ramesh Kannan', 'SALES_RECONCILIATION', NOW() - INTERVAL '30 minutes', 'PENDING_VERIFICATION', 'Shift A Payment Collection (₹1,98,600 recorded vs ₹1,98,890 expected)', 'pr-01', TRUE, '₹289.70 cash/rounding variance', '{"VERIFY","RETURN"}'),
  ('ver-003', 'stn-01', 'sh-01', 'usr-op-02', 'Suresh Verma', 'FUEL_DISPENSING', NOW() - INTERVAL '2 hours', 'VERIFIED', 'XP95 Premium Dispensing Entry (280 L)', 'fdr-01-03', FALSE, NULL, '{}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO variances (id, station_id, source_type, source_reference_id, shift_id, attendant_id, attendant_name, expected_value, actual_value, variance, unit, severity, status, detected_at) VALUES
  ('var-001', 'stn-01', 'PAYMENT_VARIANCE', 'pr-01', 'sh-01', 'usr-attendant-01', 'Ramesh Kannan', 198889.70, 198600.00, -289.70, 'INR', 'MEDIUM', 'OPEN', NOW() - INTERVAL '30 minutes'),
  ('var-002', 'stn-01', 'INVENTORY_VARIANCE', 'dip-01-02', NULL, NULL, 'Rajesh Kumar', 15000, 14850, -150, 'L', 'HIGH', 'UNDER_REVIEW', NOW() - INTERVAL '4 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO credit_customers (id, dealer_id, customer_code, customer_name, customer_type, contact_person, phone, email, city, state, credit_limit, current_outstanding, available_credit, status) VALUES
  ('cust-01', 'dealer-01', 'CR-LOG-01', 'Sri Sai Transport & Logistics', 'FLEET', 'Venkatesh Naidu', '+91 98491 55667', 'accounts@srisailogistics.in', 'Hyderabad', 'Telangana', 500000, 185000, 315000, 'ACTIVE'),
  ('cust-02', 'dealer-01', 'CR-CRG-02', 'Deccan Express Cargo Movers', 'FLEET', 'Imran Ali', '+91 98855 44332', 'billing@deccanexpress.in', 'Hyderabad', 'Telangana', 350000, 92400, 257600, 'ACTIVE'),
  ('cust-03', 'dealer-01', 'CR-INF-03', 'Metro Infra Builders Pvt Ltd', 'BUSINESS', 'Prakash Rao', '+91 99080 11229', 'fleet@metroinfra.co.in', 'Secunderabad', 'Telangana', 250000, 210000, 40000, 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO credit_transactions (id, dealer_id, station_id, customer_id, transaction_number, transaction_date, description, fuel_type, quantity, unit, amount, transaction_type, reference_type, created_by) VALUES
  ('ctx-01', 'dealer-01', 'stn-01', 'cust-01', 'CTX-2026-1001', NOW() - INTERVAL '2 days', 'Heavy fleet diesel refuel (1,200 L)', 'HSD (High Speed Diesel)', 1200, 'Litres', 107544, 'CREDIT_SALE', 'SALE', 'usr-manager-01'),
  ('ctx-02', 'dealer-01', 'stn-01', 'cust-02', 'CTX-2026-1002', NOW() - INTERVAL '1 day', 'Night route fleet diesel refuel', 'HSD (High Speed Diesel)', 800, 'Litres', 71696, 'CREDIT_SALE', 'SALE', 'usr-manager-01')
ON CONFLICT (id) DO NOTHING;

INSERT INTO credit_payments (id, dealer_id, customer_id, payment_number, payment_date, amount, payment_method, reference_number, notes, recorded_by) VALUES
  ('cpy-01', 'dealer-01', 'cust-01', 'CPY-2026-501', NOW() - INTERVAL '12 hours', 50000, 'UPI', 'UTR984910221', 'Part settlement against monthly fleet bill', 'usr-manager-01')
ON CONFLICT (id) DO NOTHING;

INSERT INTO maintenance_records (id, dealer_id, station_id, asset_type, asset_id, asset_name, title, description, priority, status, reported_by, reported_at) VALUES
  ('maint-01', 'dealer-01', 'stn-01', 'NOZZLE', 'nz-01-01-04', 'Nozzle N-04 (MS Petrol)', 'Auto-cutoff trigger sticking slightly on full tank', 'Intermittent auto-shutoff delay observed during high flow fueling.', 'HIGH', 'REPORTED', 'usr-attendant-01', NOW() - INTERVAL '3 hours'),
  ('maint-02', 'dealer-01', 'stn-01', 'DISPENSER', 'dsp-01-02', 'Dispenser 02 (Bay B)', 'Printer paper cutter blade servicing', 'Thermal receipt printer jammed twice during commercial billing.', 'MEDIUM', 'IN_PROGRESS', 'usr-manager-01', NOW() - INTERVAL '1 day'),
  ('maint-03', 'dealer-01', 'stn-01', 'TANK', 'tnk-01-02', 'Underground Tank 02 (HSD Diesel)', 'ATG float sensor calibration check', 'Routine quarterly automated tank gauge calibration.', 'LOW', 'COMPLETED', 'usr-manager-01', NOW() - INTERVAL '2 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO compliance_documents (id, dealer_id, station_id, document_type, document_number, title, issuing_authority, issue_date, expiry_date, status, version, uploaded_by) VALUES
  ('doc-01', 'dealer-01', 'stn-01', 'LICENSE', 'PESO-HYD-2026-441', 'PESO Explosives Petroleum Storage Licence', 'Petroleum and Explosives Safety Organisation', (CURRENT_DATE - INTERVAL '180 days')::date::text, (CURRENT_DATE + INTERVAL '365 days')::date::text, 'ACTIVE', 1, 'usr-dealer-01'),
  ('doc-02', 'dealer-01', 'stn-01', 'INSPECTION', 'FIRE-TS-2026-109', 'Fire Safety & Forecourt NOC Certificate', 'Telangana State Fire Services', (CURRENT_DATE - INTERVAL '345 days')::date::text, (CURRENT_DATE + INTERVAL '20 days')::date::text, 'EXPIRING_SOON', 1, 'usr-manager-01'),
  ('doc-03', 'dealer-01', 'stn-01', 'CERTIFICATE', 'LM-WT-2026-882', 'Weights & Measures Dispenser Stamping Certificate', 'Legal Metrology Dept', (CURRENT_DATE - INTERVAL '330 days')::date::text, (CURRENT_DATE + INTERVAL '35 days')::date::text, 'PENDING_RENEWAL', 1, 'usr-manager-01')
ON CONFLICT (id) DO NOTHING;

INSERT INTO audit_logs (id, dealer_id, station_id, entity_type, entity_id, action, description, performed_by, performed_at, severity) VALUES
  ('aud-seed-01', 'dealer-01', 'stn-01', 'SHIFT', 'sh-01', 'STATUS_CHANGED', 'Morning Forecourt Shift opened by Rajesh Kumar', 'usr-manager-01', NOW() - INTERVAL '5 hours', 'LOW'),
  ('aud-seed-02', 'dealer-01', 'stn-01', 'FUEL_RECEIPT', 'fr-01-01', 'VERIFIED', 'Verified IOCL tanker delivery DEL-IOCL-8841 (11,985 L HSD)', 'usr-manager-01', NOW() - INTERVAL '22 hours', 'LOW'),
  ('aud-seed-03', 'dealer-01', 'stn-01', 'PAYMENT_RECONCILIATION', 'pr-01', 'SUBMITTED', 'Shift A collection handover submitted with ₹289.70 variance', 'usr-attendant-01', NOW() - INTERVAL '30 minutes', 'MEDIUM'),
  ('aud-seed-04', 'dealer-01', 'stn-01', 'MAINTENANCE', 'maint-01', 'CREATED', 'Reported Nozzle N-04 auto-cutoff sticking issue', 'usr-attendant-01', NOW() - INTERVAL '3 hours', 'HIGH')
ON CONFLICT (id) DO NOTHING;

INSERT INTO notifications (id, type, title, message, severity, status, station_id, recipient_roles, action_url, created_at) VALUES
  ('notif-01', 'SHIFT_PENDING_VERIFICATION', 'Shift A Verification Pending', 'Ramesh Kannan submitted Morning Shift closing readings and ₹1,98,600 payment handover.', 'WARNING', 'UNREAD', 'stn-01', '{"STATION_MANAGER","DEALER_OWNER"}', '/manager/verification', NOW() - INTERVAL '30 minutes'),
  ('notif-02', 'DELIVERY_DISCREPANCY', 'Tanker Delivery Awaiting Verification', 'IOCL MS delivery DEL-IOCL-8904 (9,980 L) is awaiting manager sign-off.', 'INFO', 'UNREAD', 'stn-01', '{"STATION_MANAGER"}', '/manager/deliveries', NOW() - INTERVAL '2 hours'),
  ('notif-03', 'DOCUMENT_EXPIRING', 'Fire Safety NOC Expiring in 20 Days', 'Renew Fire Safety & Forecourt NOC (FIRE-TS-2026-109) for Highway Super Fuels.', 'CRITICAL', 'UNREAD', 'stn-01', '{"STATION_MANAGER","DEALER_OWNER"}', '/manager/compliance', NOW() - INTERVAL '6 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO customer_submissions (id, type, station_id, name, phone, message, rating, submitted_at, status) VALUES
  ('sub-seed-01', 'feedback', 'stn-01', 'Karthikeya Reddy', '+91 98481 77665', 'Clean forecourt and quick UPI billing at Bay A.', 5, NOW() - INTERVAL '4 hours', 'new'),
  ('sub-seed-02', 'complaint', 'stn-01', 'Srinivas Rao', '+91 97012 33441', 'Air pressure inflator near Bay B was temporarily offline this morning.', 3, NOW() - INTERVAL '1 day', 'reviewed')
ON CONFLICT (id) DO NOTHING;

INSERT INTO organization_subscriptions (id, organization_id, organization_name, plan_id, plan_name, status, amount, billing_interval, current_stations_count, max_stations, current_users_count, max_users, auto_renew) VALUES
  ('osub-01', 'dealer-01', 'Highway Super Fuels Group', 'plan-growth', 'Growth', 'Active', 7999, 'MONTHLY', 5, 10, 6, 100, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO platform_features (id, key, name, category, description, global_status, enabled_org_count, tier_requirement) VALUES
  ('feat-shifts', 'shifts', 'Shift & Roster Management', 'Operations', 'Forecourt shift scheduling, handover, and attendant assignments.', 'ENABLED', 1, 'Starter'),
  ('feat-lubricants', 'lubricants', 'Lubricant Catalog & Sales', 'Sales', 'Opening/closing lubricant counts and manager catalog CRUD.', 'ENABLED', 1, 'Starter'),
  ('feat-dips', 'dip_readings', 'Physical Tank Dip Audits', 'Inventory', 'Calibrated dip rod entry with book-stock variance alerts.', 'ENABLED', 1, 'Growth'),
  ('feat-deliveries', 'deliveries', 'Tanker Delivery Reconciliation', 'Inventory', 'OMC tanker receipt matching and discrepancy verification.', 'ENABLED', 1, 'Growth'),
  ('feat-credit', 'credit', 'Fleet Credit (Khata)', 'Credit', 'Corporate fleet credit limits, fuel bills, and aging tracking.', 'ENABLED', 1, 'Growth'),
  ('feat-compliance', 'compliance', 'Compliance Vault & Expiry Alerts', 'Compliance', 'PESO, Fire NOC, and Legal Metrology stamping tracker.', 'ENABLED', 1, 'Enterprise')
ON CONFLICT (id) DO NOTHING;

INSERT INTO support_issues (id, organization_id, organization_name, station_id, station_name, reported_by, reported_by_email, category, priority, status, subject, description) VALUES
  ('sup-tkt-01', 'dealer-01', 'Highway Super Fuels Group', 'stn-01', 'Highway Super Fuels', 'Rajesh Kumar', 'manager@highwayfuels.com', 'HARDWARE', 'MEDIUM', 'OPEN', 'Thermal receipt printer intermittent on Dispenser 02', 'Requested firmware/driver guidance for Gilbarco Encore printer bay.')
ON CONFLICT (id) DO NOTHING;
