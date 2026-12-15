CREATE TYPE "public"."jenis_mutasi" AS ENUM('MASUK', 'KELUAR', 'PENYESUAIAN');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('PEMILIK', 'ADMIN', 'KASIR');--> statement-breakpoint
CREATE TYPE "public"."tipe_field" AS ENUM('TEKS', 'ANGKA', 'TANGGAL', 'PILIHAN');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "barang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"sku" text NOT NULL,
	"barcode" text,
	"nama" text NOT NULL,
	"kategori_id" uuid,
	"satuan_id" uuid,
	"harga_beli" integer DEFAULT 0 NOT NULL,
	"harga_jual" integer DEFAULT 0 NOT NULL,
	"stok" integer DEFAULT 0 NOT NULL,
	"stok_minimum" integer DEFAULT 0 NOT NULL,
	"atribut" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "custom_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"entitas" text DEFAULT 'barang' NOT NULL,
	"kode" text NOT NULL,
	"label" text NOT NULL,
	"tipe" "tipe_field" NOT NULL,
	"opsi" jsonb,
	"wajib" boolean DEFAULT false NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "kategori" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"nama" text NOT NULL,
	"parent_id" uuid
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mutasi_stok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"barang_id" uuid NOT NULL,
	"jenis" "jenis_mutasi" NOT NULL,
	"qty" integer NOT NULL,
	"stok_setelah" integer NOT NULL,
	"catatan" text,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "satuan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"nama" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "toko" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"jenis_usaha" text,
	"paket" text DEFAULT 'gratis' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"nama" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'KASIR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "barang" ADD CONSTRAINT "barang_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "barang" ADD CONSTRAINT "barang_kategori_id_kategori_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "barang" ADD CONSTRAINT "barang_satuan_id_satuan_id_fk" FOREIGN KEY ("satuan_id") REFERENCES "public"."satuan"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "custom_fields" ADD CONSTRAINT "custom_fields_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "kategori" ADD CONSTRAINT "kategori_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "kategori" ADD CONSTRAINT "kategori_parent_id_kategori_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."kategori"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mutasi_stok" ADD CONSTRAINT "mutasi_stok_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mutasi_stok" ADD CONSTRAINT "mutasi_stok_barang_id_barang_id_fk" FOREIGN KEY ("barang_id") REFERENCES "public"."barang"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mutasi_stok" ADD CONSTRAINT "mutasi_stok_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "satuan" ADD CONSTRAINT "satuan_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "users" ADD CONSTRAINT "users_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "barang_toko_sku_uq" ON "barang" USING btree ("toko_id","sku");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "barang_toko_idx" ON "barang" USING btree ("toko_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "barang_atribut_gin" ON "barang" USING gin ("atribut");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "custom_fields_uq" ON "custom_fields" USING btree ("toko_id","entitas","kode");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "kategori_toko_idx" ON "kategori" USING btree ("toko_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mutasi_toko_barang_idx" ON "mutasi_stok" USING btree ("toko_id","barang_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "satuan_toko_idx" ON "satuan" USING btree ("toko_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_toko_idx" ON "users" USING btree ("toko_id");