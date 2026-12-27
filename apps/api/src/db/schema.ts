/**
 * Ngan Tun database schema, Release 1 (PostgreSQL, Drizzle ORM).
 * Source of truth for the data model. ER diagram: docs/architecture.md section 4.
 * Names and limits follow docs/api/openapi.yaml.
 * After every change run `pnpm --filter @ngan-tun/api db:generate` and commit apps/api/migrations (ADR-0001).
 *
 * "API rule" marks a rule that spans several rows or tables, so the API enforces it, not the database.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date());

// ---------- Enums ----------

export const userRole = pgEnum("user_role", ["SD_ADMIN", "JOB_POSTER", "STUDENT"]);
/** GENERAL is added in Release 2. */
export const jobType = pgEnum("job_type", ["HIGH_SKILL"]);
export const categoryRequestStatus = pgEnum("category_request_status", [
  "PENDING_SD_APPROVAL",
  "APPROVED",
  "REJECTED",
]);
export const jobStatus = pgEnum("job_status", ["OPEN", "CLOSED"]);
export const applicationStatus = pgEnum("application_status", [
  "PENDING_REVIEW",
  "ACCEPTED",
  "REJECTED",
]);
export const notificationType = pgEnum("notification_type", [
  "APPLICATION_ACCEPTED",
  "APPLICATION_REJECTED",
]);
export const workLogStatus = pgEnum("work_log_status", [
  "SUBMITTED",
  "REVISION_REQUESTED",
  "APPROVED",
]);

// ---------- Scholarship tiers, users and sessions (#35, #43) ----------

/** Required hours are data, not code: the official table is still pending (#43). */
export const scholarshipTiers = pgTable(
  "scholarship_tiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull().unique(),
    /** Required weighted hours per semester. */
    requiredHours: numeric("required_hours", { precision: 6, scale: 2 }).notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [check("scholarship_tiers_hours_positive", sql`${t.requiredHours} > 0`)],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Stored in lower case. */
    email: varchar("email", { length: 255 }).notNull().unique(),
    /** Null when the user signs in another way, for example CMU sign-in. */
    passwordHash: text("password_hash"),
    displayName: varchar("display_name", { length: 200 }).notNull(),
    role: userRole("role").notNull(),
    /** `studentId` in the API. */
    studentCode: varchar("student_code", { length: 20 }).unique(),
    scholarshipTierId: uuid("scholarship_tier_id").references(() => scholarshipTiers.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("users_email_lower_case", sql`${t.email} = lower(${t.email})`),
    check(
      "users_student_fields",
      sql`(${t.role} = 'STUDENT' AND ${t.studentCode} IS NOT NULL) OR (${t.role} <> 'STUDENT' AND ${t.studentCode} IS NULL AND ${t.scholarshipTierId} IS NULL)`,
    ),
  ],
);

/**
 * Server-side sessions behind the `sid` cookie. Only a SHA-256 hash of the token is stored, so a leaked
 * table cannot be used to sign in. Signing out deletes the row.
 *
 * API rule: reject and delete a session whose expires_at has passed.
 */
export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the cookie token, 64 lower-case hex characters. */
    tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("sessions_user_idx").on(t.userId),
    index("sessions_expires_at_idx").on(t.expiresAt),
    check("sessions_token_hash_format", sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
    check("sessions_expiry_after_creation", sql`${t.expiresAt} > ${t.createdAt}`),
  ],
);

// ---------- Semesters and settings (#21, #28, #42) ----------

/**
 * A work log counts in the semester that contains its work_date.
 * Seed data; the date ranges must not overlap.
 */
export const semesters = pgTable(
  "semesters",
  {
    /** For example 2569-2. */
    code: varchar("code", { length: 6 }).primaryKey(),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on").notNull(),
  },
  (t) => [
    check("semesters_code_format", sql`${t.code} ~ '^[0-9]{4}-[123]$'`),
    check("semesters_dates_order", sql`${t.endsOn} > ${t.startsOn}`),
  ],
);

/** Rules that SD Admin can change. Always one row, with id 1. */
export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    currentSemester: varchar("current_semester", { length: 6 })
      .notNull()
      .references(() => semesters.code),
    /** Provisional until #42 is answered. */
    maxSubCriteriaPerJob: integer("max_sub_criteria_per_job").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("settings_single_row", sql`${t.id} = 1`),
    check("settings_max_sub_criteria_range", sql`${t.maxSubCriteriaPerJob} BETWEEN 1 AND 18`),
  ],
);

// ---------- Job categories (#40, #41) ----------

export const jobCategories = pgTable(
  "job_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull().unique(),
    description: varchar("description", { length: 1000 }),
    jobType: jobType("job_type").default("HIGH_SKILL").notNull(),
    maxMultiplier: numeric("max_multiplier", { precision: 3, scale: 2 }).notNull(),
    /** Categories are deactivated, never deleted, because jobs refer to them. */
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("job_categories_multiplier_range", sql`${t.maxMultiplier} BETWEEN 1.0 AND 2.0`)],
);

export const categoryRequests = pgTable(
  "category_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestedBy: uuid("requested_by")
      .notNull()
      .references(() => users.id),
    name: varchar("name", { length: 100 }).notNull(),
    description: varchar("description", { length: 1000 }).notNull(),
    proposedMultiplier: numeric("proposed_multiplier", { precision: 3, scale: 2 }).notNull(),
    status: categoryRequestStatus("status").default("PENDING_SD_APPROVAL").notNull(),
    rejectionReason: text("rejection_reason"),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    /** The category created when the request is approved. */
    categoryId: uuid("category_id").references(() => jobCategories.id),
    createdAt: createdAt(),
  },
  (t) => [
    index("category_requests_status_idx").on(t.status, t.createdAt),
    index("category_requests_requested_by_idx").on(t.requestedBy),
    check("category_requests_multiplier_range", sql`${t.proposedMultiplier} BETWEEN 1.0 AND 2.0`),
    check(
      "category_requests_reason_required",
      sql`${t.status} <> 'REJECTED' OR length(trim(coalesce(${t.rejectionReason}, ''))) > 0`,
    ),
    check(
      "category_requests_category_required",
      sql`${t.status} <> 'APPROVED' OR ${t.categoryId} IS NOT NULL`,
    ),
    check(
      "category_requests_reviewer_required",
      sql`${t.status} = 'PENDING_SD_APPROVAL' OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL)`,
    ),
  ],
);

// ---------- sPLO catalog: 6 domains, 18 sub-criteria (#15, #16, #27) ----------

/** A new version is added next to the old one, so old scores keep their meaning (#37). */
export const sploRubrics = pgTable(
  "splo_rubrics",
  {
    /** For example V5. */
    version: varchar("version", { length: 20 }).primaryKey(),
    isActive: boolean("is_active").default(false).notNull(),
  },
  (t) => [
    uniqueIndex("splo_rubrics_one_active_idx")
      .on(t.isActive)
      .where(sql`${t.isActive}`),
  ],
);

export const sploDomains = pgTable(
  "splo_domains",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    rubricVersion: varchar("rubric_version", { length: 20 })
      .notNull()
      .references(() => sploRubrics.version),
    number: integer("number").notNull(),
    name: varchar("name", { length: 200 }).notNull(),
  },
  (t) => [
    unique("splo_domains_version_number_unique").on(t.rubricVersion, t.number),
    check("splo_domains_number_range", sql`${t.number} BETWEEN 1 AND 6`),
  ],
);

export const sploSubCriteria = pgTable(
  "splo_sub_criteria",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    domainId: uuid("domain_id")
      .notNull()
      .references(() => sploDomains.id),
    /** Must match the ENGiNX code. */
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 300 }).notNull(),
  },
  (t) => [unique("splo_sub_criteria_domain_code_unique").on(t.domainId, t.code)],
);

/** Behavioural descriptor for each level from 1 to 4. */
export const sploRubricLevels = pgTable(
  "splo_rubric_levels",
  {
    subCriterionId: uuid("sub_criterion_id")
      .notNull()
      .references(() => sploSubCriteria.id),
    level: integer("level").notNull(),
    descriptor: text("descriptor").notNull(),
  },
  (t) => [
    primaryKey({ name: "splo_rubric_levels_pk", columns: [t.subCriterionId, t.level] }),
    check("splo_rubric_levels_range", sql`${t.level} BETWEEN 1 AND 4`),
  ],
);

// ---------- Jobs (#15, #16, #44) ----------

/**
 * API rules: multiplier must not exceed the category's cap; a job has at least one sub-criterion and at
 * most settings.max_sub_criteria_per_job; the terms are locked once someone has applied.
 */
export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    posterId: uuid("poster_id")
      .notNull()
      .references(() => users.id),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => jobCategories.id),
    /** Copied from settings when published. sPLO scores count in this semester. */
    semester: varchar("semester", { length: 6 })
      .notNull()
      .references(() => semesters.code),
    rubricVersion: varchar("rubric_version", { length: 20 })
      .notNull()
      .references(() => sploRubrics.version),
    title: varchar("title", { length: 200 }).notNull(),
    description: varchar("description", { length: 5000 }).notNull(),
    multiplier: numeric("multiplier", { precision: 3, scale: 2 }).notNull(),
    openings: integer("openings").notNull(),
    status: jobStatus("status").default("OPEN").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("jobs_status_category_idx").on(t.status, t.categoryId),
    index("jobs_poster_idx").on(t.posterId),
    index("jobs_semester_idx").on(t.semester),
    check("jobs_multiplier_range", sql`${t.multiplier} BETWEEN 1.0 AND 2.0`),
    check("jobs_openings_positive", sql`${t.openings} > 0`),
  ],
);

export const jobSubCriteria = pgTable(
  "job_sub_criteria",
  {
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    subCriterionId: uuid("sub_criterion_id")
      .notNull()
      .references(() => sploSubCriteria.id),
  },
  (t) => [
    primaryKey({ name: "job_sub_criteria_pk", columns: [t.jobId, t.subCriterionId] }),
    index("job_sub_criteria_sub_criterion_idx").on(t.subCriterionId),
  ],
);

/** Position 1 to 5, unique per job, so a job has at most 5 questions. */
export const jobQuestions = pgTable(
  "job_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: varchar("text", { length: 500 }).notNull(),
  },
  (t) => [
    unique("job_questions_job_position_unique").on(t.jobId, t.position),
    check("job_questions_position_range", sql`${t.position} BETWEEN 1 AND 5`),
  ],
);

// ---------- Applications (#17, #45, #25) ----------

/** API rules: the job must be open; only the student, the job's poster or SD Admin may read the resume. */
export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    /** Key of the PDF in the resume volume. Never return it to the client. */
    resumeFileKey: varchar("resume_file_key", { length: 255 }).notNull().unique(),
    resumeOriginalName: varchar("resume_original_name", { length: 255 }).notNull(),
    resumeSizeBytes: integer("resume_size_bytes").notNull(),
    status: applicationStatus("status").default("PENDING_REVIEW").notNull(),
    /** Message from the poster to the student. */
    decisionMessage: text("decision_message"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("applications_job_student_unique").on(t.jobId, t.studentId),
    index("applications_student_idx").on(t.studentId),
    check("applications_resume_max_5mb", sql`${t.resumeSizeBytes} BETWEEN 1 AND 5242880`),
    check(
      "applications_decided_at_required",
      sql`${t.status} = 'PENDING_REVIEW' OR ${t.decidedAt} IS NOT NULL`,
    ),
  ],
);

/** API rule: every question of the job must be answered. */
export const applicationAnswers = pgTable(
  "application_answers",
  {
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => jobQuestions.id),
    answer: varchar("answer", { length: 2000 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "application_answers_pk", columns: [t.applicationId, t.questionId] }),
    check("application_answers_not_blank", sql`length(trim(${t.answer})) > 0`),
  ],
);

/** In-app result notices (#45). */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id),
    type: notificationType("type").notNull(),
    message: text("message").notNull(),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_created_idx").on(t.userId, t.createdAt)],
);

// ---------- Work logs (#20, #21, #22, #28) ----------

/**
 * The database calculates hours and weighted_hours from the times, rounded half up to 2 decimals.
 * Totals are the sum of these columns, so the student summary and the CSV export always agree.
 *
 * API rules: the application must be accepted; work_date is not in the future and falls in a known
 * semester; work logs of one student do not overlap.
 */
export const workLogs = pgTable(
  "work_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id),
    /** Date and times are Asia/Bangkok local time. */
    workDate: date("work_date").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    hours: numeric("hours", { precision: 5, scale: 2 })
      .notNull()
      .generatedAlwaysAs(sql`round(extract(epoch from (end_time - start_time)) / 3600, 2)`),
    taskSummary: varchar("task_summary", { length: 2000 }).notNull(),
    status: workLogStatus("status").default("SUBMITTED").notNull(),
    /** Copied from the job on approval, so later job edits do not change approved hours. */
    multiplier: numeric("multiplier", { precision: 3, scale: 2 }),
    /** Null until approved. */
    weightedHours: numeric("weighted_hours", { precision: 5, scale: 2 }).generatedAlwaysAs(
      sql`round(extract(epoch from (end_time - start_time)) * multiplier / 3600, 2)`,
    ),
    feedback: varchar("feedback", { length: 1000 }),
    rating: integer("rating"),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("work_logs_application_status_idx").on(t.applicationId, t.status),
    index("work_logs_status_date_idx").on(t.status, t.workDate),
    check("work_logs_time_order", sql`${t.endTime} > ${t.startTime}`),
    check("work_logs_multiplier_range", sql`${t.multiplier} BETWEEN 1.0 AND 2.0`),
    check("work_logs_rating_range", sql`${t.rating} BETWEEN 1 AND 5`),
    check(
      "work_logs_multiplier_when_approved",
      sql`(${t.status} = 'APPROVED') = (${t.multiplier} IS NOT NULL)`,
    ),
    check(
      "work_logs_reviewer_when_approved",
      sql`${t.status} <> 'APPROVED' OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL)`,
    ),
    check(
      "work_logs_revision_feedback",
      sql`${t.status} <> 'REVISION_REQUESTED' OR length(trim(coalesce(${t.feedback}, ''))) > 0`,
    ),
  ],
);

// ---------- sPLO evaluation (#27, #25) ----------

/** One evaluation per accepted application. Saving again replaces the scores. */
export const evaluations = pgTable("evaluations", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .unique()
    .references(() => applications.id),
  evaluatorId: uuid("evaluator_id")
    .notNull()
    .references(() => users.id),
  comment: varchar("comment", { length: 2000 }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** API rule: exactly one level for each sub-criterion of the job. Level 3 or higher is a pass. */
export const evaluationScores = pgTable(
  "evaluation_scores",
  {
    evaluationId: uuid("evaluation_id")
      .notNull()
      .references(() => evaluations.id, { onDelete: "cascade" }),
    subCriterionId: uuid("sub_criterion_id")
      .notNull()
      .references(() => sploSubCriteria.id),
    level: integer("level").notNull(),
  },
  (t) => [
    primaryKey({ name: "evaluation_scores_pk", columns: [t.evaluationId, t.subCriterionId] }),
    check("evaluation_scores_level_range", sql`${t.level} BETWEEN 1 AND 4`),
  ],
);
