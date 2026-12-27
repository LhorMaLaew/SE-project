CREATE TYPE "public"."application_status" AS ENUM('PENDING_REVIEW', 'ACCEPTED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."category_request_status" AS ENUM('PENDING_SD_APPROVAL', 'APPROVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('OPEN', 'CLOSED');--> statement-breakpoint
CREATE TYPE "public"."job_type" AS ENUM('HIGH_SKILL');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('APPLICATION_ACCEPTED', 'APPLICATION_REJECTED');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('SD_ADMIN', 'JOB_POSTER', 'STUDENT');--> statement-breakpoint
CREATE TYPE "public"."work_log_status" AS ENUM('SUBMITTED', 'REVISION_REQUESTED', 'APPROVED');--> statement-breakpoint
CREATE TABLE "application_answers" (
	"application_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"answer" varchar(2000) NOT NULL,
	CONSTRAINT "application_answers_pk" PRIMARY KEY("application_id","question_id"),
	CONSTRAINT "application_answers_not_blank" CHECK (length(trim("application_answers"."answer")) > 0)
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"resume_file_key" varchar(255) NOT NULL,
	"resume_original_name" varchar(255) NOT NULL,
	"resume_size_bytes" integer NOT NULL,
	"status" "application_status" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"decision_message" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "applications_resume_file_key_unique" UNIQUE("resume_file_key"),
	CONSTRAINT "applications_job_student_unique" UNIQUE("job_id","student_id"),
	CONSTRAINT "applications_resume_max_5mb" CHECK ("applications"."resume_size_bytes" BETWEEN 1 AND 5242880),
	CONSTRAINT "applications_decided_at_required" CHECK ("applications"."status" = 'PENDING_REVIEW' OR "applications"."decided_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "category_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requested_by" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" varchar(1000) NOT NULL,
	"proposed_multiplier" numeric(3, 2) NOT NULL,
	"status" "category_request_status" DEFAULT 'PENDING_SD_APPROVAL' NOT NULL,
	"rejection_reason" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"category_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_requests_multiplier_range" CHECK ("category_requests"."proposed_multiplier" BETWEEN 1.0 AND 2.0),
	CONSTRAINT "category_requests_reason_required" CHECK ("category_requests"."status" <> 'REJECTED' OR length(trim(coalesce("category_requests"."rejection_reason", ''))) > 0),
	CONSTRAINT "category_requests_category_required" CHECK ("category_requests"."status" <> 'APPROVED' OR "category_requests"."category_id" IS NOT NULL),
	CONSTRAINT "category_requests_reviewer_required" CHECK ("category_requests"."status" = 'PENDING_SD_APPROVAL' OR ("category_requests"."reviewed_by" IS NOT NULL AND "category_requests"."reviewed_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "evaluation_scores" (
	"evaluation_id" uuid NOT NULL,
	"sub_criterion_id" uuid NOT NULL,
	"level" integer NOT NULL,
	CONSTRAINT "evaluation_scores_pk" PRIMARY KEY("evaluation_id","sub_criterion_id"),
	CONSTRAINT "evaluation_scores_level_range" CHECK ("evaluation_scores"."level" BETWEEN 1 AND 4)
);
--> statement-breakpoint
CREATE TABLE "evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"evaluator_id" uuid NOT NULL,
	"comment" varchar(2000),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evaluations_application_id_unique" UNIQUE("application_id")
);
--> statement-breakpoint
CREATE TABLE "job_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" varchar(1000),
	"job_type" "job_type" DEFAULT 'HIGH_SKILL' NOT NULL,
	"max_multiplier" numeric(3, 2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "job_categories_multiplier_range" CHECK ("job_categories"."max_multiplier" BETWEEN 1.0 AND 2.0)
);
--> statement-breakpoint
CREATE TABLE "job_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" varchar(500) NOT NULL,
	CONSTRAINT "job_questions_job_position_unique" UNIQUE("job_id","position"),
	CONSTRAINT "job_questions_position_range" CHECK ("job_questions"."position" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "job_sub_criteria" (
	"job_id" uuid NOT NULL,
	"sub_criterion_id" uuid NOT NULL,
	CONSTRAINT "job_sub_criteria_pk" PRIMARY KEY("job_id","sub_criterion_id")
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poster_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"semester" varchar(6) NOT NULL,
	"rubric_version" varchar(20) NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" varchar(5000) NOT NULL,
	"multiplier" numeric(3, 2) NOT NULL,
	"openings" integer NOT NULL,
	"status" "job_status" DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jobs_multiplier_range" CHECK ("jobs"."multiplier" BETWEEN 1.0 AND 2.0),
	CONSTRAINT "jobs_openings_positive" CHECK ("jobs"."openings" > 0)
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"application_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"message" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scholarship_tiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"required_hours" numeric(6, 2) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scholarship_tiers_name_unique" UNIQUE("name"),
	CONSTRAINT "scholarship_tiers_hours_positive" CHECK ("scholarship_tiers"."required_hours" > 0)
);
--> statement-breakpoint
CREATE TABLE "semesters" (
	"code" varchar(6) PRIMARY KEY NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	CONSTRAINT "semesters_code_format" CHECK ("semesters"."code" ~ '^[0-9]{4}-[123]$'),
	CONSTRAINT "semesters_dates_order" CHECK ("semesters"."ends_on" > "semesters"."starts_on")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"current_semester" varchar(6) NOT NULL,
	"max_sub_criteria_per_job" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_single_row" CHECK ("settings"."id" = 1),
	CONSTRAINT "settings_max_sub_criteria_range" CHECK ("settings"."max_sub_criteria_per_job" BETWEEN 1 AND 18)
);
--> statement-breakpoint
CREATE TABLE "splo_domains" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rubric_version" varchar(20) NOT NULL,
	"number" integer NOT NULL,
	"name" varchar(200) NOT NULL,
	CONSTRAINT "splo_domains_version_number_unique" UNIQUE("rubric_version","number"),
	CONSTRAINT "splo_domains_number_range" CHECK ("splo_domains"."number" BETWEEN 1 AND 6)
);
--> statement-breakpoint
CREATE TABLE "splo_rubric_levels" (
	"sub_criterion_id" uuid NOT NULL,
	"level" integer NOT NULL,
	"descriptor" text NOT NULL,
	CONSTRAINT "splo_rubric_levels_pk" PRIMARY KEY("sub_criterion_id","level"),
	CONSTRAINT "splo_rubric_levels_range" CHECK ("splo_rubric_levels"."level" BETWEEN 1 AND 4)
);
--> statement-breakpoint
CREATE TABLE "splo_rubrics" (
	"version" varchar(20) PRIMARY KEY NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "splo_sub_criteria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"domain_id" uuid NOT NULL,
	"code" varchar(20) NOT NULL,
	"name" varchar(300) NOT NULL,
	CONSTRAINT "splo_sub_criteria_domain_code_unique" UNIQUE("domain_id","code")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text,
	"display_name" varchar(200) NOT NULL,
	"role" "user_role" NOT NULL,
	"student_code" varchar(20),
	"scholarship_tier_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_student_code_unique" UNIQUE("student_code"),
	CONSTRAINT "users_email_lower_case" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_student_fields" CHECK (("users"."role" = 'STUDENT' AND "users"."student_code" IS NOT NULL) OR ("users"."role" <> 'STUDENT' AND "users"."student_code" IS NULL AND "users"."scholarship_tier_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "work_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"work_date" date NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"hours" numeric(5, 2) GENERATED ALWAYS AS (round(extract(epoch from (end_time - start_time)) / 3600, 2)) STORED NOT NULL,
	"task_summary" varchar(2000) NOT NULL,
	"status" "work_log_status" DEFAULT 'SUBMITTED' NOT NULL,
	"multiplier" numeric(3, 2),
	"weighted_hours" numeric(5, 2) GENERATED ALWAYS AS (round(extract(epoch from (end_time - start_time)) * multiplier / 3600, 2)) STORED,
	"feedback" varchar(1000),
	"rating" integer,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_logs_time_order" CHECK ("work_logs"."end_time" > "work_logs"."start_time"),
	CONSTRAINT "work_logs_multiplier_range" CHECK ("work_logs"."multiplier" BETWEEN 1.0 AND 2.0),
	CONSTRAINT "work_logs_rating_range" CHECK ("work_logs"."rating" BETWEEN 1 AND 5),
	CONSTRAINT "work_logs_multiplier_when_approved" CHECK (("work_logs"."status" = 'APPROVED') = ("work_logs"."multiplier" IS NOT NULL)),
	CONSTRAINT "work_logs_reviewer_when_approved" CHECK ("work_logs"."status" <> 'APPROVED' OR ("work_logs"."reviewed_by" IS NOT NULL AND "work_logs"."reviewed_at" IS NOT NULL)),
	CONSTRAINT "work_logs_revision_feedback" CHECK ("work_logs"."status" <> 'REVISION_REQUESTED' OR length(trim(coalesce("work_logs"."feedback", ''))) > 0)
);
--> statement-breakpoint
ALTER TABLE "application_answers" ADD CONSTRAINT "application_answers_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_answers" ADD CONSTRAINT "application_answers_question_id_job_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."job_questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_requests" ADD CONSTRAINT "category_requests_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_requests" ADD CONSTRAINT "category_requests_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_requests" ADD CONSTRAINT "category_requests_category_id_job_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."job_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evaluation_scores" ADD CONSTRAINT "evaluation_scores_evaluation_id_evaluations_id_fk" FOREIGN KEY ("evaluation_id") REFERENCES "public"."evaluations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evaluation_scores" ADD CONSTRAINT "evaluation_scores_sub_criterion_id_splo_sub_criteria_id_fk" FOREIGN KEY ("sub_criterion_id") REFERENCES "public"."splo_sub_criteria"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_evaluator_id_users_id_fk" FOREIGN KEY ("evaluator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_questions" ADD CONSTRAINT "job_questions_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_sub_criteria" ADD CONSTRAINT "job_sub_criteria_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_sub_criteria" ADD CONSTRAINT "job_sub_criteria_sub_criterion_id_splo_sub_criteria_id_fk" FOREIGN KEY ("sub_criterion_id") REFERENCES "public"."splo_sub_criteria"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_poster_id_users_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_category_id_job_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."job_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_semester_semesters_code_fk" FOREIGN KEY ("semester") REFERENCES "public"."semesters"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_rubric_version_splo_rubrics_version_fk" FOREIGN KEY ("rubric_version") REFERENCES "public"."splo_rubrics"("version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_current_semester_semesters_code_fk" FOREIGN KEY ("current_semester") REFERENCES "public"."semesters"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splo_domains" ADD CONSTRAINT "splo_domains_rubric_version_splo_rubrics_version_fk" FOREIGN KEY ("rubric_version") REFERENCES "public"."splo_rubrics"("version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splo_rubric_levels" ADD CONSTRAINT "splo_rubric_levels_sub_criterion_id_splo_sub_criteria_id_fk" FOREIGN KEY ("sub_criterion_id") REFERENCES "public"."splo_sub_criteria"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splo_sub_criteria" ADD CONSTRAINT "splo_sub_criteria_domain_id_splo_domains_id_fk" FOREIGN KEY ("domain_id") REFERENCES "public"."splo_domains"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_scholarship_tier_id_scholarship_tiers_id_fk" FOREIGN KEY ("scholarship_tier_id") REFERENCES "public"."scholarship_tiers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_logs" ADD CONSTRAINT "work_logs_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_logs" ADD CONSTRAINT "work_logs_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "applications_student_idx" ON "applications" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "category_requests_status_idx" ON "category_requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "category_requests_requested_by_idx" ON "category_requests" USING btree ("requested_by");--> statement-breakpoint
CREATE INDEX "job_sub_criteria_sub_criterion_idx" ON "job_sub_criteria" USING btree ("sub_criterion_id");--> statement-breakpoint
CREATE INDEX "jobs_status_category_idx" ON "jobs" USING btree ("status","category_id");--> statement-breakpoint
CREATE INDEX "jobs_poster_idx" ON "jobs" USING btree ("poster_id");--> statement-breakpoint
CREATE INDEX "jobs_semester_idx" ON "jobs" USING btree ("semester");--> statement-breakpoint
CREATE INDEX "notifications_user_created_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "splo_rubrics_one_active_idx" ON "splo_rubrics" USING btree ("is_active") WHERE "splo_rubrics"."is_active";--> statement-breakpoint
CREATE INDEX "work_logs_application_status_idx" ON "work_logs" USING btree ("application_id","status");--> statement-breakpoint
CREATE INDEX "work_logs_status_date_idx" ON "work_logs" USING btree ("status","work_date");