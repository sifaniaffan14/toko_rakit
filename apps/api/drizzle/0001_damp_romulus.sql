CREATE TABLE IF NOT EXISTS "pengaturan" (
	"toko_id" uuid NOT NULL,
	"kunci" text NOT NULL,
	"nilai" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "pengaturan_toko_id_kunci_pk" PRIMARY KEY("toko_id","kunci")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "toko_modul" (
	"toko_id" uuid NOT NULL,
	"modul_kode" text NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"pengaturan" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "toko_modul_toko_id_modul_kode_pk" PRIMARY KEY("toko_id","modul_kode")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "pengaturan" ADD CONSTRAINT "pengaturan_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "toko_modul" ADD CONSTRAINT "toko_modul_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
