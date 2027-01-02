CREATE TABLE "book" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loan" (
	"id" text PRIMARY KEY NOT NULL,
	"book_id" text NOT NULL REFERENCES "book"("id"),
	"member_id" text NOT NULL REFERENCES "member"("id"),
	"due_date" date NOT NULL,
	"returned_at" date,
	"extended_at" date
);
