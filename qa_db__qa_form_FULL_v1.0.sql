-- QA Form v1.0 (04/11/2026) - tao day du schema qa_form trong qa_db (cung noi dung ung dung tu chay luc khoi dong). | cap nhat 13/11/2026: + sap_rows (tab SAP). | 18/11/2026: + edit_requests, edit_marks, duyet bieu mau (Manager), bo ngoai le seed_refresh. | 20/11/2026: event edit_pending. | 28/11/2026: release_master / release_specs / release_log (Product Release). | 29/11/2026: admin_log opt_list (Danh mục chọn), trace_forms (Hồ sơ truy xuất).
-- Chay bang qa_rw (hoac postgres roi ALTER SCHEMA qa_form OWNER TO qa_rw):  psql -U qa_rw -d qa_db -f qa_db__qa_form_FULL_v1.0.sql
-- Chay lai nhieu lan khong loi, khong doi du lieu. Bieu mau goc duoc ung dung tu nap khi bang templates trong.
BEGIN;
CREATE SCHEMA IF NOT EXISTS qa_form;
CREATE TABLE IF NOT EXISTS qa_form.submissions (
  id              bigserial PRIMARY KEY,
  doc_no          text        NOT NULL UNIQUE,
  form_code       text        NOT NULL,
  form_version    integer     NOT NULL,
  work_date       date        NOT NULL,
  shift           text        NOT NULL,
  header          jsonb       NOT NULL DEFAULT '{}'::jsonb,
  data            jsonb       NOT NULL DEFAULT '{}'::jsonb,
  result          jsonb       NOT NULL DEFAULT '{}'::jsonb,
  ng_count        integer     NOT NULL DEFAULT 0,
  she_ng_count    integer     NOT NULL DEFAULT 0,
  status          text        NOT NULL DEFAULT 'draft',
  revision        integer     NOT NULL DEFAULT 0,
  created_by      integer     NOT NULL,
  created_by_user text        NOT NULL,
  created_by_name text        NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_by      integer,
  updated_by_name text,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  submitted_by      integer,
  submitted_by_name text,
  submitted_at      timestamptz,
  approved_by       integer,
  approved_by_name  text,
  approved_at       timestamptz,
  approve_comment   text,
  returned_by       integer,
  returned_by_name  text,
  returned_at       timestamptz,
  return_reason     text,
  deleted_at        timestamptz,
  deleted_by        integer,
  edit_count        integer NOT NULL DEFAULT 0,
  last_edit_by      integer,
  last_edit_by_name text,
  last_edit_at      timestamptz,
  last_edit_reason  text,
  copied_from       bigint REFERENCES qa_form.submissions(id),
  cancel_reason     text,
  cancelled_by      integer,
  cancelled_by_name text,
  cancelled_at      timestamptz,
  CONSTRAINT submissions_status_check CHECK (status IN ('draft', 'submitted', 'returned', 'approved', 'cancelled')),
  CONSTRAINT submissions_approved_chk CHECK (status <> 'approved' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)),
  CONSTRAINT submissions_sod_chk CHECK (approved_by IS NULL OR approved_by <> submitted_by)
);
CREATE INDEX IF NOT EXISTS submissions_form_date_idx ON qa_form.submissions (form_code, work_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS submissions_status_idx    ON qa_form.submissions (status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS submissions_creator_idx   ON qa_form.submissions (created_by);
CREATE INDEX IF NOT EXISTS submissions_po1_idx ON qa_form.submissions (lower(btrim(coalesce(header->>'po1', ''))), form_code) WHERE deleted_at IS NULL;
CREATE TABLE IF NOT EXISTS qa_form.photos (
  id              bigserial PRIMARY KEY,
  submission_id   bigint      NOT NULL REFERENCES qa_form.submissions(id),
  item_key        text        NOT NULL,
  mime            text        NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  bytes           bytea       NOT NULL,
  size            integer     NOT NULL CHECK (size > 0 AND size <= 2097152),
  uploaded_by     integer     NOT NULL,
  uploaded_by_name text       NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);
CREATE INDEX IF NOT EXISTS photos_submission_idx ON qa_form.photos (submission_id) WHERE deleted_at IS NULL;
CREATE TABLE IF NOT EXISTS qa_form.events (
  id              bigserial PRIMARY KEY,
  submission_id   bigint      NOT NULL REFERENCES qa_form.submissions(id),
  action          text        NOT NULL CHECK (action IN ('create', 'save', 'submit', 'return', 'approve', 'reopen', 'delete', 'photo_add', 'photo_del', 'edit_approved', 'copy', 'cancel')),
  actor_id        integer     NOT NULL,
  actor_user      text        NOT NULL,
  actor_name      text        NOT NULL,
  comment         text,
  detail          jsonb,
  ip              text,
  at              timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_submission_idx ON qa_form.events (submission_id, at);
CREATE TABLE IF NOT EXISTS qa_form.templates (
  id                bigserial PRIMARY KEY,
  code              text        NOT NULL,
  version           integer     NOT NULL CHECK (version > 0),
  status            text        NOT NULL CHECK (status IN ('draft', 'active', 'retired')),
  data              jsonb       NOT NULL,
  note              text,
  created_by        integer,
  created_by_name   text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_by        integer,
  updated_by_name   text,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  published_by      integer,
  published_by_name text,
  published_at      timestamptz,
  CONSTRAINT templates_code_version_uq UNIQUE (code, version)
);
CREATE UNIQUE INDEX IF NOT EXISTS templates_one_active ON qa_form.templates (code) WHERE status = 'active';
CREATE UNIQUE INDEX IF NOT EXISTS templates_one_draft  ON qa_form.templates (code) WHERE status = 'draft';
CREATE TABLE IF NOT EXISTS qa_form.ref_images (
  id               bigserial PRIMARY KEY,
  mime             text        NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  bytes            bytea       NOT NULL,
  size             integer     NOT NULL CHECK (size > 0 AND size <= 2097152),
  uploaded_by      integer,
  uploaded_by_name text,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS qa_form.user_roles (
  user_id          integer     PRIMARY KEY,
  username         text        NOT NULL,
  full_name        text,
  role             text        CHECK (role IN ('none', 'view', 'input', 'approve', 'admin')),
  portal_level     text,
  portal_role      text,
  first_seen       timestamptz DEFAULT now(),
  last_seen        timestamptz DEFAULT now(),
  updated_by       integer,
  updated_by_name  text,
  updated_at       timestamptz
);
CREATE TABLE IF NOT EXISTS qa_form.admin_log (
  id          bigserial PRIMARY KEY,
  action      text        NOT NULL,
  target      text,
  actor_id    integer,
  actor_name  text,
  detail      jsonb,
  ip          text,
  at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_log_at_idx ON qa_form.admin_log (at DESC);
-- Quan ly nguoi dung (09/11/2026, bo dung chung _portal_kit/portal-perms.js; thay Phan vai / user_roles.role)
CREATE TABLE IF NOT EXISTS qa_form.pp_seen (
  username text PRIMARY KEY, name text, level text, portal_admin boolean NOT NULL DEFAULT false,
  first_seen timestamptz NOT NULL DEFAULT now(), last_seen timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS qa_form.pp_perms (
  username text PRIMARY KEY, role text, scope jsonb, extra jsonb, blocked boolean NOT NULL DEFAULT false, note text,
  updated_by text, updated_at timestamptz NOT NULL DEFAULT now()
);
-- Chu ky nguoi dung (11/11/2026): anh bat bien (moi lan doi = 1 dong moi) + cai dat hien hanh tung nguoi.
-- Gui duyet / phe duyet chup lai sig_images.id vao phieu (submit_sig / approve_sig) -> doi chu ky sau nay khong doi phieu da ky.
CREATE TABLE IF NOT EXISTS qa_form.sig_images (
  id               bigserial PRIMARY KEY,
  username         text        NOT NULL,
  mime             text        NOT NULL CHECK (mime IN ('image/png', 'image/jpeg')),
  bytes            bytea       NOT NULL,
  size             integer     NOT NULL CHECK (size > 0 AND size <= 600000),
  source           text        NOT NULL DEFAULT 'own',
  created_by_name  text,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS qa_form.signers (
  username         text PRIMARY KEY,
  position         text,
  sig_id           bigint REFERENCES qa_form.sig_images(id),
  use_rca          boolean     NOT NULL DEFAULT false,
  updated_by_name  text,
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE qa_form.submissions ADD COLUMN IF NOT EXISTS submit_sig bigint;
ALTER TABLE qa_form.submissions ADD COLUMN IF NOT EXISTS approve_sig bigint;
-- 12/11/2026: ngay cuoi cung ghi trong phieu (phieu dung nhieu ngay: work_date = ngay dau, date_to = ngay cuoi) -> loc / truy xuat theo khoang ngay
ALTER TABLE qa_form.submissions ADD COLUMN IF NOT EXISTS date_to date;
-- Du lieu SAP (13/11/2026, tab SAP): moi dong = 1 pallet (SSCC) theo mau "SAP TEMPLATE.xlsx"; nap tu Excel hoac tu SAP (SAP_FEED_URL).
-- rkey = SSCC (neu co) hoac "PO|ITEMCODE|BATCH" (dong chi co ITEM CODE + PO luc moi tao BOM) -> nap lai khong trung.
CREATE TABLE IF NOT EXISTS qa_form.sap_rows (
  id             bigserial PRIMARY KEY,
  rkey           text NOT NULL UNIQUE,
  itemcode       text NOT NULL,
  itemname       text,
  batch          text,
  po             text NOT NULL,
  sscc           text,
  qty            numeric,
  docdate        date,
  doctime        text,
  mnfdate        date,
  expdate        date,
  source         text,
  loaded_by_name text,
  loaded_at      timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE qa_form.sap_rows ADD COLUMN IF NOT EXISTS po_status text;
CREATE INDEX IF NOT EXISTS sap_rows_doc_idx ON qa_form.sap_rows (docdate DESC, doctime DESC);
CREATE INDEX IF NOT EXISTS sap_rows_po_idx ON qa_form.sap_rows (po);
CREATE INDEX IF NOT EXISTS sap_rows_batch_idx ON qa_form.sap_rows (batch);
-- Cai dat cua tab: perms = ma tran quyen theo vai tro
CREATE TABLE IF NOT EXISTS qa_form.app_settings (
  key             text PRIMARY KEY,
  value           jsonb NOT NULL,
  updated_by_name text,
  updated_at      timestamptz NOT NULL DEFAULT now()
);
-- 18/11/2026 (audit): sua phieu DA DUYET phai qua yeu cau + duyet (nguoi duyet khac nguoi yeu cau); o da sua to xanh (edit_marks)
CREATE TABLE IF NOT EXISTS qa_form.edit_requests (
  id                bigserial PRIMARY KEY,
  submission_id     bigint      NOT NULL REFERENCES qa_form.submissions(id),
  status            text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'withdrawn')),
  base_revision     integer     NOT NULL,
  header            jsonb       NOT NULL DEFAULT '{}'::jsonb,
  data              jsonb       NOT NULL DEFAULT '{}'::jsonb,
  changes           jsonb       NOT NULL DEFAULT '[]'::jsonb,
  reason            text        NOT NULL,
  requested_by      integer     NOT NULL,
  requested_by_user text        NOT NULL,
  requested_by_name text        NOT NULL,
  requested_at      timestamptz NOT NULL DEFAULT now(),
  decided_by        integer,
  decided_by_name   text,
  decided_at        timestamptz,
  decide_comment    text,
  CONSTRAINT edit_requests_sod_chk CHECK (decided_by IS NULL OR status = 'withdrawn' OR decided_by <> requested_by)
);
CREATE UNIQUE INDEX IF NOT EXISTS edit_requests_one_pending ON qa_form.edit_requests (submission_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS edit_requests_status_idx ON qa_form.edit_requests (status, requested_at DESC);
ALTER TABLE qa_form.submissions ADD COLUMN IF NOT EXISTS edit_marks jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE qa_form.events DROP CONSTRAINT IF EXISTS events_action_check;
ALTER TABLE qa_form.events ADD CONSTRAINT events_action_check CHECK (action IN ('create', 'save', 'submit', 'return', 'approve', 'reopen', 'delete', 'photo_add', 'photo_del',
  'edit_approved', 'copy', 'cancel', 'edit_request', 'edit_reject', 'edit_withdraw', 'edit_pending'));
-- 18/11/2026 (audit): nang version bieu mau = Admin soan nhap -> Gui duyet -> Manager duyet & ban hanh (khac nguoi gui) / tu choi
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS review_status text;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS submitted_by integer;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS submitted_by_name text;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS submit_note text;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS reviewed_by_name text;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS reject_reason text;
ALTER TABLE qa_form.templates ADD COLUMN IF NOT EXISTS changes jsonb;
ALTER TABLE qa_form.admin_log DROP CONSTRAINT IF EXISTS admin_log_action_check;
ALTER TABLE qa_form.admin_log ADD CONSTRAINT admin_log_action_check CHECK (action IN ('template_seed', 'template_draft', 'template_publish', 'template_discard', 'role_set', 'ref_image_add',
  'user_perm', 'perm_matrix', 'signature', 'sap_load', 'template_submit', 'template_withdraw', 'template_reject', 'tpl_managers', 'freq_set', 'opt_list', 'trace_forms'));
-- 28/11/2026: Product Release (so hoa MASTER DATA RELEASE INSPECTION 2026.xlsm): moi batch 1 dong + tieu chuan theo ma hang (CodeLink) + nhat ky
CREATE TABLE IF NOT EXISTS qa_form.release_master (
  rkey            text PRIMARY KEY,                                   -- BATCH|item (file goc co batch trung so khac ma hang)
  batch           text        NOT NULL,
  ptype           text        NOT NULL CHECK (ptype IN ('powder', 'liquid', 'oil')),
  item            text, name text, po text, qty numeric, recipe text, mfg date, exp date, client text, remark text,
  res             jsonb       NOT NULL DEFAULT '{}'::jsonb,
  sub_id          bigint REFERENCES qa_form.submissions(id),
  source          text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  updated_by_name text
);
CREATE INDEX IF NOT EXISTS release_master_type_idx ON qa_form.release_master (ptype, mfg DESC);
CREATE INDEX IF NOT EXISTS release_master_batch_idx ON qa_form.release_master (batch);
CREATE TABLE IF NOT EXISTS qa_form.release_specs (
  item text PRIMARY KEY, name text, recipe text, color text, density text, acidity text, tpc text, net text, tare text,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by_name text
);
CREATE TABLE IF NOT EXISTS qa_form.release_log (
  id bigserial PRIMARY KEY, batch text, action text NOT NULL, actor_name text, detail jsonb, at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS release_log_batch_idx ON qa_form.release_log (batch, at DESC);
CREATE OR REPLACE FUNCTION qa_form.templates_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'draft' THEN RAISE EXCEPTION 'Khong xoa duoc template da ban hanh (%, v%)', OLD.code, OLD.version; END IF;
    RETURN OLD;
  END IF;
  -- 18/11/2026 (audit): bo ngoai le seed_refresh (12/11) - noi dung ban da ban hanh khong bao gio doi; moi thay doi = phien ban moi do Manager duyet
  IF OLD.status <> 'draft' AND (NEW.data IS DISTINCT FROM OLD.data OR NEW.version <> OLD.version OR NEW.code <> OLD.code) THEN
    RAISE EXCEPTION 'Khong sua duoc noi dung template da ban hanh (%, v%) - hay tao phien ban moi', OLD.code, OLD.version;
  END IF;
  IF OLD.status = 'retired' AND NEW.status <> 'retired' THEN RAISE EXCEPTION 'Khong kich hoat lai duoc phien ban da thay the'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS templates_guard ON qa_form.templates;
CREATE TRIGGER templates_guard BEFORE UPDATE OR DELETE ON qa_form.templates FOR EACH ROW EXECUTE FUNCTION qa_form.templates_guard();
COMMIT;
