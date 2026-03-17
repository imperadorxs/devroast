CREATE TYPE "public"."code_lang" AS ENUM('javascript', 'typescript', 'tsx', 'jsx', 'python', 'rust', 'go', 'java', 'cpp', 'php', 'sql', 'html', 'css', 'bash', 'json', 'yaml', 'markdown', 'ruby', 'swift', 'kotlin', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."issue_severity" AS ENUM('critical', 'warning', 'good');--> statement-breakpoint
CREATE TYPE "public"."verdict" AS ENUM('legendary_disaster', 'needs_serious_help', 'mediocre', 'not_bad', 'actually_decent');--> statement-breakpoint
CREATE TABLE "issues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"severity" "issue_severity" NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"lang" "code_lang" NOT NULL,
	"line_count" integer NOT NULL,
	"score" numeric(3, 1) NOT NULL,
	"verdict" "verdict" NOT NULL,
	"roast_quote" text NOT NULL,
	"roast_mode" boolean DEFAULT false NOT NULL,
	"suggested_fix" text,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_submissions_leaderboard" ON "submissions" USING btree ("is_public","score","created_at");