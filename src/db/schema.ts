import {
	boolean,
	index,
	integer,
	numeric,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const issueSeverityEnum = pgEnum("issue_severity", ["critical", "warning", "good"]);

export const verdictEnum = pgEnum("verdict", [
	"legendary_disaster", // 0.0 – 2.0
	"needs_serious_help", // 2.1 – 4.0
	"mediocre", //          4.1 – 6.0
	"not_bad", //           6.1 – 8.0
	"actually_decent", //   8.1 – 10.0
]);

export const codeLangEnum = pgEnum("code_lang", [
	"javascript",
	"typescript",
	"tsx",
	"jsx",
	"python",
	"rust",
	"go",
	"java",
	"cpp",
	"php",
	"sql",
	"html",
	"css",
	"bash",
	"json",
	"yaml",
	"markdown",
	"ruby",
	"swift",
	"kotlin",
	"unknown",
]);

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const submissions = pgTable(
	"submissions",
	{
		id: uuid().primaryKey().defaultRandom(),
		code: text().notNull(),
		lang: codeLangEnum().notNull(),
		lineCount: integer().notNull(),
		score: numeric({ precision: 3, scale: 1 }).notNull(),
		verdict: verdictEnum().notNull(),
		roastQuote: text().notNull(),
		roastMode: boolean().notNull().default(false),
		suggestedFix: text(),
		isPublic: boolean().notNull().default(true),
		createdAt: timestamp().notNull().defaultNow(),
	},
	(t) => [index("idx_submissions_leaderboard").on(t.isPublic, t.score, t.createdAt)]
);

export const issues = pgTable("issues", {
	id: uuid().primaryKey().defaultRandom(),
	submissionId: uuid()
		.notNull()
		.references(() => submissions.id, { onDelete: "cascade" }),
	severity: issueSeverityEnum().notNull(),
	title: varchar({ length: 255 }).notNull(),
	description: text().notNull(),
	order: integer().notNull(),
});
