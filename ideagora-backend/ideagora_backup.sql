--
-- PostgreSQL database dump
--

\restrict 8XF5Ri0O8YBhvi96n7GMUkt0rW3aNebf2k28R6dDDNOdPOeN5VutRe57Ol9eA9H

-- Dumped from database version 16.16 (Debian 16.16-1.pgdg13+1)
-- Dumped by pg_dump version 16.16 (Debian 16.16-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: nest_outbox; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA nest_outbox;


ALTER SCHEMA nest_outbox OWNER TO postgres;

--
-- Name: citext; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;


--
-- Name: EXTENSION citext; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION citext IS 'data type for case-insensitive character strings';


--
-- Name: entity_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.entity_status AS ENUM (
    'ACTIVE',
    'INACTIVE'
);


ALTER TYPE public.entity_status OWNER TO postgres;

--
-- Name: notification_type; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.notification_type AS ENUM (
    'PROJECT_INVITATION',
    'PROJECT_REVIEW_DECISION',
    'DIRECTOR_PROFILE_DECISION',
    'PROJECT_MODERATION'
);


ALTER TYPE public.notification_type OWNER TO postgres;

--
-- Name: project_feedback_category; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_feedback_category AS ENUM (
    'DOCUMENTATION',
    'CONTENT',
    'METHODOLOGY',
    'RESULTS',
    'TECHNICAL'
);


ALTER TYPE public.project_feedback_category OWNER TO postgres;

--
-- Name: project_invitation_role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_invitation_role AS ENUM (
    'COLLABORATOR',
    'DIRECTOR'
);


ALTER TYPE public.project_invitation_role OWNER TO postgres;

--
-- Name: project_invitation_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_invitation_status AS ENUM (
    'PENDING',
    'ACCEPTED',
    'REJECTED'
);


ALTER TYPE public.project_invitation_status OWNER TO postgres;

--
-- Name: project_member_role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_member_role AS ENUM (
    'OWNER',
    'COLLABORATOR'
);


ALTER TYPE public.project_member_role OWNER TO postgres;

--
-- Name: project_report_reason; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_report_reason AS ENUM (
    'SPAM',
    'INAPPROPRIATE',
    'COPYRIGHT',
    'MISLEADING',
    'OTHER'
);


ALTER TYPE public.project_report_reason OWNER TO postgres;

--
-- Name: project_report_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_report_status AS ENUM (
    'PENDING',
    'ESCALATED',
    'DISMISSED',
    'RESOLVED'
);


ALTER TYPE public.project_report_status OWNER TO postgres;

--
-- Name: project_review_decision; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_review_decision AS ENUM (
    'APPROVED',
    'CHANGES_REQUESTED',
    'REJECTED'
);


ALTER TYPE public.project_review_decision OWNER TO postgres;

--
-- Name: project_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.project_status AS ENUM (
    'DRAFT',
    'IN_REVIEW',
    'CHANGES_REQUESTED',
    'APPROVED',
    'REJECTED',
    'PUBLISHED',
    'HIDDEN'
);


ALTER TYPE public.project_status OWNER TO postgres;

--
-- Name: token_type; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.token_type AS ENUM (
    'EMAIL_VERIFICATION',
    'PASSWORD_RESET',
    'ADMIN_PASSWORD_SETUP'
);


ALTER TYPE public.token_type OWNER TO postgres;

--
-- Name: university_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.university_status AS ENUM (
    'PENDING',
    'ACTIVE',
    'INACTIVE'
);


ALTER TYPE public.university_status OWNER TO postgres;

--
-- Name: user_role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.user_role AS ENUM (
    'ADMIN_GLOBAL',
    'ADMIN_LOCAL',
    'STUDENT',
    'DIRECTOR'
);


ALTER TYPE public.user_role OWNER TO postgres;

--
-- Name: user_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.user_status AS ENUM (
    'PENDING_VERIFICATION',
    'ACTIVE',
    'SUSPENDED'
);


ALTER TYPE public.user_status OWNER TO postgres;

--
-- Name: validation_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.validation_status AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED',
    'DRAFT'
);


ALTER TYPE public.validation_status OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: dead_letters; Type: TABLE; Schema: nest_outbox; Owner: postgres
--

CREATE TABLE nest_outbox.dead_letters (
    id text NOT NULL,
    seq bigint NOT NULL,
    topic text NOT NULL,
    payload jsonb,
    headers jsonb NOT NULL,
    key text,
    created_at bigint NOT NULL,
    attempts integer NOT NULL,
    last_error text,
    history jsonb NOT NULL,
    reason text NOT NULL,
    failed_at bigint NOT NULL
);


ALTER TABLE nest_outbox.dead_letters OWNER TO postgres;

--
-- Name: inbox; Type: TABLE; Schema: nest_outbox; Owner: postgres
--

CREATE TABLE nest_outbox.inbox (
    consumer text NOT NULL,
    message_id text NOT NULL,
    processed_at bigint NOT NULL
);


ALTER TABLE nest_outbox.inbox OWNER TO postgres;

--
-- Name: messages; Type: TABLE; Schema: nest_outbox; Owner: postgres
--

CREATE TABLE nest_outbox.messages (
    seq bigint NOT NULL,
    id text NOT NULL,
    topic text NOT NULL,
    payload jsonb,
    headers jsonb NOT NULL,
    key text,
    created_at bigint NOT NULL,
    available_at bigint NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    last_error text,
    history jsonb DEFAULT '[]'::jsonb NOT NULL,
    lease_owner text,
    lease_until bigint
);


ALTER TABLE nest_outbox.messages OWNER TO postgres;

--
-- Name: messages_seq_seq; Type: SEQUENCE; Schema: nest_outbox; Owner: postgres
--

ALTER TABLE nest_outbox.messages ALTER COLUMN seq ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME nest_outbox.messages_seq_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: migrations; Type: TABLE; Schema: nest_outbox; Owner: postgres
--

CREATE TABLE nest_outbox.migrations (
    version integer NOT NULL,
    name text NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE nest_outbox.migrations OWNER TO postgres;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO postgres;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id bigint NOT NULL,
    actor_id uuid,
    actor_name character varying(200),
    action character varying(60) NOT NULL,
    entity_type character varying(60),
    entity_id character varying(60),
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    ip_address inet,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.audit_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.audit_logs_id_seq OWNER TO postgres;

--
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- Name: campuses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.campuses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    university_id uuid NOT NULL,
    name public.citext NOT NULL,
    legal_name character varying(200),
    province character varying(100) NOT NULL,
    city character varying(100) NOT NULL,
    reference character varying(255),
    status public.entity_status DEFAULT 'ACTIVE'::public.entity_status NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.campuses OWNER TO postgres;

--
-- Name: careers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.careers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    faculty_id uuid NOT NULL,
    code character varying(30) NOT NULL,
    name public.citext NOT NULL,
    status public.entity_status DEFAULT 'ACTIVE'::public.entity_status NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.careers OWNER TO postgres;

--
-- Name: director_documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.director_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    director_profile_id uuid NOT NULL,
    file_name character varying(255) NOT NULL,
    storage_path character varying(500) NOT NULL,
    mime_type character varying(100) DEFAULT 'application/pdf'::character varying NOT NULL,
    size_bytes integer NOT NULL,
    uploaded_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.director_documents OWNER TO postgres;

--
-- Name: director_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.director_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    summary text,
    specializations jsonb DEFAULT '[]'::jsonb NOT NULL,
    academic_degrees jsonb DEFAULT '[]'::jsonb NOT NULL,
    work_experience jsonb DEFAULT '[]'::jsonb NOT NULL,
    external_links jsonb DEFAULT '[]'::jsonb NOT NULL,
    validation_status public.validation_status DEFAULT 'PENDING'::public.validation_status NOT NULL,
    validated_by uuid,
    validated_at timestamp(6) with time zone,
    rejection_reason text,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT ck_dp_validation CHECK ((((validation_status = ANY (ARRAY['DRAFT'::public.validation_status, 'PENDING'::public.validation_status])) AND (validated_by IS NULL) AND (validated_at IS NULL)) OR ((validation_status = ANY (ARRAY['APPROVED'::public.validation_status, 'REJECTED'::public.validation_status])) AND (validated_by IS NOT NULL) AND (validated_at IS NOT NULL))))
);


ALTER TABLE public.director_profiles OWNER TO postgres;

--
-- Name: faculties; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.faculties (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    university_id uuid NOT NULL,
    campus_id uuid,
    name public.citext NOT NULL,
    acronym character varying(20),
    status public.entity_status DEFAULT 'ACTIVE'::public.entity_status NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.faculties OWNER TO postgres;

--
-- Name: interest_catalog; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.interest_catalog (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name public.citext NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.interest_catalog OWNER TO postgres;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type public.notification_type NOT NULL,
    title character varying(160) NOT NULL,
    message character varying(500) NOT NULL,
    entity_type character varying(60),
    entity_id character varying(60),
    read_at timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: project_favorites; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_favorites (
    project_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_favorites OWNER TO postgres;

--
-- Name: project_feedback; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_feedback (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    author_id uuid NOT NULL,
    category public.project_feedback_category NOT NULL,
    body text NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_feedback OWNER TO postgres;

--
-- Name: project_files; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    file_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    uploaded_by uuid NOT NULL,
    file_name character varying(255) NOT NULL,
    description character varying(300),
    storage_path character varying(500) NOT NULL,
    mime_type character varying(120) NOT NULL,
    extension character varying(10) NOT NULL,
    size_bytes integer NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    is_current boolean DEFAULT true NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_files OWNER TO postgres;

--
-- Name: project_invitations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_invitations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    invited_user_id uuid NOT NULL,
    invited_by uuid NOT NULL,
    role public.project_invitation_role NOT NULL,
    status public.project_invitation_status DEFAULT 'PENDING'::public.project_invitation_status NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    responded_at timestamp(6) with time zone
);


ALTER TABLE public.project_invitations OWNER TO postgres;

--
-- Name: project_likes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_likes (
    project_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_likes OWNER TO postgres;

--
-- Name: project_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role public.project_member_role DEFAULT 'COLLABORATOR'::public.project_member_role NOT NULL,
    joined_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_members OWNER TO postgres;

--
-- Name: project_reports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    reporter_id uuid NOT NULL,
    reason public.project_report_reason NOT NULL,
    details character varying(1000),
    status public.project_report_status DEFAULT 'PENDING'::public.project_report_status NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp(6) with time zone,
    resolution character varying(500),
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_reports OWNER TO postgres;

--
-- Name: project_reviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    reviewer_id uuid NOT NULL,
    decision public.project_review_decision NOT NULL,
    comments text NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.project_reviews OWNER TO postgres;

--
-- Name: projects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    university_id uuid NOT NULL,
    campus_id uuid,
    faculty_id uuid,
    career_id uuid,
    director_id uuid,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    keywords jsonb DEFAULT '[]'::jsonb NOT NULL,
    status public.project_status DEFAULT 'DRAFT'::public.project_status NOT NULL,
    submitted_at timestamp(6) with time zone,
    approved_at timestamp(6) with time zone,
    published_at timestamp(6) with time zone,
    view_count integer DEFAULT 0 NOT NULL,
    download_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.projects OWNER TO postgres;

--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.refresh_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash character varying(128) NOT NULL,
    expires_at timestamp(6) with time zone NOT NULL,
    revoked_at timestamp(6) with time zone,
    user_agent character varying(255),
    ip_address inet,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.refresh_tokens OWNER TO postgres;

--
-- Name: universities; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.universities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    accreditation_code public.citext NOT NULL,
    name public.citext NOT NULL,
    acronym character varying(20),
    province character varying(100) NOT NULL,
    city character varying(100) NOT NULL,
    website character varying(255),
    status public.university_status DEFAULT 'PENDING'::public.university_status NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.universities OWNER TO postgres;

--
-- Name: university_domains; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.university_domains (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    university_id uuid NOT NULL,
    campus_id uuid,
    domain public.citext NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.university_domains OWNER TO postgres;

--
-- Name: user_interests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_interests (
    user_id uuid NOT NULL,
    interest_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_interests OWNER TO postgres;

--
-- Name: user_suspensions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_suspensions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    created_by uuid NOT NULL,
    reason text NOT NULL,
    starts_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    ends_at timestamp(6) with time zone,
    lifted_at timestamp(6) with time zone,
    lifted_by uuid,
    lift_reason text,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_suspensions OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email public.citext NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    username public.citext,
    role public.user_role DEFAULT 'STUDENT'::public.user_role NOT NULL,
    status public.user_status DEFAULT 'PENDING_VERIFICATION'::public.user_status NOT NULL,
    university_id uuid,
    campus_id uuid,
    faculty_id uuid,
    career_id uuid,
    phone character varying(20),
    job_title character varying(120),
    avatar_url character varying(500),
    email_verified_at timestamp(6) with time zone,
    failed_login_attempts smallint DEFAULT 0 NOT NULL,
    locked_until timestamp(6) with time zone,
    last_login_at timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: verification_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.verification_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type public.token_type NOT NULL,
    token_hash character varying(128) NOT NULL,
    expires_at timestamp(6) with time zone NOT NULL,
    used_at timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.verification_tokens OWNER TO postgres;

--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Data for Name: dead_letters; Type: TABLE DATA; Schema: nest_outbox; Owner: postgres
--

COPY nest_outbox.dead_letters (id, seq, topic, payload, headers, key, created_at, attempts, last_error, history, reason, failed_at) FROM stdin;
\.


--
-- Data for Name: inbox; Type: TABLE DATA; Schema: nest_outbox; Owner: postgres
--

COPY nest_outbox.inbox (consumer, message_id, processed_at) FROM stdin;
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: nest_outbox; Owner: postgres
--

COPY nest_outbox.messages (seq, id, topic, payload, headers, key, created_at, available_at, attempts, last_error, history, lease_owner, lease_until) FROM stdin;
\.


--
-- Data for Name: migrations; Type: TABLE DATA; Schema: nest_outbox; Owner: postgres
--

COPY nest_outbox.migrations (version, name, applied_at) FROM stdin;
1	initial	2026-12-16 15:01:34.594295+00
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
74880a1c-2e97-4f15-b19b-f8cf8bb5d901	5275d4f02c762ccba5cff1453d67a2a2c7582bb192285f3b3dc132dcbbc7aa9d	\N	20261207000000_baseline	A migration failed to apply. New migrations cannot be applied before the error is recovered from. Read more about how to resolve migration issues in a production database: https://pris.ly/d/migrate-resolve\n\nMigration name: 20261207000000_baseline\n\nDatabase error code: 42601\n\nDatabase error:\nERROR: syntax error at or near "﻿"\n\nPosition:\n[1m  0[0m\n[1m  1[1;31m ﻿-- CreateExtensions[0m\n\nDbError { severity: "ERROR", parsed_severity: Some(Error), code: SqlState(E42601), message: "syntax error at or near \\"\\u{feff}\\"", detail: None, hint: None, position: Some(Original(1)), where_: None, schema: None, table: None, column: None, datatype: None, constraint: None, file: Some("scan.l"), line: Some(1244), routine: Some("scanner_yyerror") }\n\n   0: sql_schema_connector::apply_migration::apply_script\n           with migration_name="20261207000000_baseline"\n             at schema-engine\\connectors\\sql-schema-connector\\src\\apply_migration.rs:113\n   1: schema_commands::commands::apply_migrations::Applying migration\n           with migration_name="20261207000000_baseline"\n             at schema-engine\\commands\\src\\commands\\apply_migrations.rs:95\n   2: schema_core::state::ApplyMigrations\n             at schema-engine\\core\\src\\state.rs:260	2026-12-16 14:03:03.979594+00	2026-12-16 14:02:38.669107+00	0
5fc57fb5-eb6c-4c26-9370-f4690049095d	fff3c45c1e2998f7b43aa3026427073d7a0a187f104ba72372ccba3e4c47f49b	2026-12-16 14:03:07.113245+00	20261207000000_baseline	\N	\N	2026-12-16 14:03:06.679846+00	1
cb1324fd-3707-42b3-840e-c9ab61a4019a	2f488f862e3bc3df41a5ab011dc6faebe2238584f3706b813b9dc3e0fa9cd9b7	2026-12-16 14:03:07.128317+00	20261207000100_project_interaction_counters	\N	\N	2026-12-16 14:03:07.116699+00	1
deaa6a49-6579-49f0-9b01-5128f4c0a8be	42e5ca5518f93fefd70357872aa2e36feb9c4a81543f961310dbf548017f3bea	2026-12-16 14:03:07.14248+00	20261209000000_director_applications	\N	\N	2026-12-16 14:03:07.131922+00	1
12efaa88-a465-4c89-b985-c09607474a28	f330a985bdd6077b25dddc6679bc482ba5e18be102f48e3b1fc7024293fc803a	2026-12-16 14:03:07.157704+00	20261209000100_director_profile_draft_constraint	\N	\N	2026-12-16 14:03:07.145895+00	1
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, metadata, ip_address, created_at) FROM stdin;
1	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGIN	AUTH_SESSION	5d599326-f44b-4c85-94b4-0e7cedff760b	{"email": "admin.global@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-16 14:43:25.456+00
2	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGOUT	AUTH_SESSION	3d58db98-4685-4e5f-b002-4948247bb9ab	{"email": "admin.global@ideagora.test"}	::1	2026-12-16 14:46:08.689+00
3	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGIN	AUTH_SESSION	5d599326-f44b-4c85-94b4-0e7cedff760b	{"email": "admin.global@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-16 14:56:04.539+00
4	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGIN	AUTH_SESSION	5d599326-f44b-4c85-94b4-0e7cedff760b	{"email": "admin.global@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-17 14:32:02.474+00
5	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGOUT	AUTH_SESSION	c481cb19-a397-419b-8b47-a18535d601bd	{"email": "admin.global@ideagora.test"}	::1	2026-12-17 14:48:37.621+00
6	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	Admin Local	AUTH_LOGIN	AUTH_SESSION	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	{"email": "admin.local@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-17 14:52:37.435+00
7	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	Admin Local	AUTH_LOGOUT	AUTH_SESSION	6da55c99-3cd3-46c3-b1e6-b7d989686e5a	{"email": "admin.local@ideagora.test"}	::1	2026-12-17 14:52:41.497+00
8	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGIN	AUTH_SESSION	5d599326-f44b-4c85-94b4-0e7cedff760b	{"email": "admin.global@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-21 12:01:13.215+00
9	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGOUT	AUTH_SESSION	b26df02f-5c49-4d80-9178-938e278309b2	{"email": "admin.global@ideagora.test"}	::1	2026-12-21 12:08:12.603+00
10	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	Admin Local	AUTH_LOGIN	AUTH_SESSION	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	{"email": "admin.local@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-21 12:08:31.578+00
11	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	Admin Local	AUTH_LOGOUT	AUTH_SESSION	9efb0531-b7da-434b-aab6-0d9f0c9432b3	{"email": "admin.local@ideagora.test"}	::1	2026-12-21 12:09:16.73+00
12	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_HIDDEN	PROJECT	20000000-0000-4000-8000-000000000002	{"status": "HIDDEN"}	::1	2026-12-21 12:15:26.391+00
13	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_FAVORITED	PROJECT	20000000-0000-4000-8000-000000000001	{"favorited": true}	::1	2026-12-21 13:42:08.735+00
14	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_UNFAVORITED	PROJECT	20000000-0000-4000-8000-000000000001	{"favorited": false}	::1	2026-12-21 13:42:12.838+00
15	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_FAVORITED	PROJECT	20000000-0000-4000-8000-000000000003	{"favorited": true}	::1	2026-12-21 13:42:19.375+00
16	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_UNFAVORITED	PROJECT	20000000-0000-4000-8000-000000000003	{"favorited": false}	::1	2026-12-21 13:42:28.891+00
17	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_PUBLISHED	PROJECT	20000000-0000-4000-8000-000000000002	{"status": "PUBLISHED"}	::1	2026-12-21 13:55:37.105+00
18	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_HIDDEN	PROJECT	20000000-0000-4000-8000-000000000002	{"status": "HIDDEN"}	::1	2026-12-21 13:56:56.125+00
19	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_FAVORITED	PROJECT	20000000-0000-4000-8000-000000000001	{"favorited": true}	::1	2026-12-21 14:47:48.676+00
20	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_UNFAVORITED	PROJECT	20000000-0000-4000-8000-000000000001	{"favorited": false}	::1	2026-12-21 14:47:50.217+00
21	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGIN	AUTH_SESSION	5d599326-f44b-4c85-94b4-0e7cedff760b	{"email": "admin.global@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-21 14:57:09.392+00
22	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGOUT	AUTH_SESSION	6484cdd3-8c11-4284-97ab-053b68c18ab4	{"email": "admin.global@ideagora.test"}	::1	2026-12-21 14:58:51.776+00
23	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	Estudiante Demo	PROJECT_FAVORITED	PROJECT	20000000-0000-4000-8000-000000000003	{"favorited": true}	::1	2026-12-21 15:04:05.659+00
24	5d599326-f44b-4c85-94b4-0e7cedff760b	Admin Global	AUTH_LOGIN	AUTH_SESSION	5d599326-f44b-4c85-94b4-0e7cedff760b	{"email": "admin.global@ideagora.test", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"}	::1	2026-12-21 16:20:27.313+00
\.


--
-- Data for Name: campuses; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.campuses (id, university_id, name, legal_name, province, city, reference, status, created_at, updated_at) FROM stdin;
3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	1c3e493f-9894-4bfa-9b45-a08af64fbc82	Campus Matriz	\N	Pichincha	Quito	Campus principal de pruebas	ACTIVE	2026-12-16 14:42:31.592+00	2026-12-16 14:42:31.592+00
\.


--
-- Data for Name: careers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.careers (id, faculty_id, code, name, status, created_at, updated_at) FROM stdin;
123010b2-3423-4cea-a73c-abfface0dd1f	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	SOFT	Ingeniería de Software	ACTIVE	2026-12-16 14:42:31.654+00	2026-12-16 14:42:31.654+00
d680a2a0-5efa-43ba-bf14-55bf5a6eb25b	1158c139-cd4a-4507-a2d8-5432fd64256c	DATA	Ciencia de Datos	ACTIVE	2026-12-16 14:42:31.664+00	2026-12-16 14:42:31.664+00
\.


--
-- Data for Name: director_documents; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.director_documents (id, director_profile_id, file_name, storage_path, mime_type, size_bytes, uploaded_at) FROM stdin;
\.


--
-- Data for Name: director_profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.director_profiles (id, user_id, summary, specializations, academic_degrees, work_experience, external_links, validation_status, validated_by, validated_at, rejection_reason, created_at, updated_at) FROM stdin;
009fd91f-7295-47fb-9abb-91e167258d8d	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Director de pruebas con experiencia en desarrollo de software e investigación aplicada.	["Ingeniería de Software", "Ciencia de Datos"]	["Maestría en Ingeniería de Software"]	["Docencia universitaria", "Dirección de proyectos"]	[]	APPROVED	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	2026-11-16 14:42:31.765+00	\N	2026-12-16 14:42:31.768+00	2026-12-16 14:42:31.768+00
\.


--
-- Data for Name: faculties; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.faculties (id, university_id, campus_id, name, acronym, status, created_at, updated_at) FROM stdin;
2a319b28-93c7-46b9-886d-ce0bc8df5d1c	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	Facultad de Ingeniería	FIS	ACTIVE	2026-12-16 14:42:31.62+00	2026-12-16 14:42:31.62+00
1158c139-cd4a-4507-a2d8-5432fd64256c	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	Facultad de Ciencias de Datos	FCD	ACTIVE	2026-12-16 14:42:31.649+00	2026-12-16 14:42:31.649+00
\.


--
-- Data for Name: interest_catalog; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.interest_catalog (id, name, is_default, created_at) FROM stdin;
dd3acb75-5247-4465-92b3-f796cb7b6522	Desarrollo web	t	2026-12-16 14:42:31.67+00
f18a26b6-33e9-48c6-a91c-6a284d8dce74	Ciencia de datos	t	2026-12-16 14:42:31.691+00
a3b7cb23-0f24-4b85-abe1-2b4e45c28517	Accesibilidad	t	2026-12-16 14:42:31.7+00
38a07c3b-6276-4bed-9fc6-ca10d4eb51a7	Investigación aplicada	t	2026-12-16 14:42:31.711+00
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, user_id, type, title, message, entity_type, entity_id, read_at, created_at) FROM stdin;
\.


--
-- Data for Name: project_favorites; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_favorites (project_id, user_id, created_at) FROM stdin;
20000000-0000-4000-8000-000000000001	24625b8d-eac0-4efc-acb3-a87677465cd1	2026-12-12 14:42:32.014+00
20000000-0000-4000-8000-000000000002	b6560530-3834-40b6-aba3-730cb5bbae52	2026-12-14 14:42:32.014+00
20000000-0000-4000-8000-000000000003	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	2026-12-21 15:04:05.643+00
\.


--
-- Data for Name: project_feedback; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_feedback (id, project_id, author_id, category, body, created_at) FROM stdin;
cfc9850f-2748-4ba3-a275-a828c411ac6f	20000000-0000-4000-8000-000000000006	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	METHODOLOGY	Amplía la descripción de la metodología y justifica la muestra utilizada.	2026-12-10 14:42:31.979+00
76c651a1-51aa-4e59-9108-6eab81dfc70c	20000000-0000-4000-8000-000000000006	b6560530-3834-40b6-aba3-730cb5bbae52	DOCUMENTATION	Agregué una nota sobre los anexos que faltan en el documento.	2026-12-11 14:42:31.979+00
12b84804-c69f-4395-b043-c8fefcbbefee	20000000-0000-4000-8000-000000000005	b6560530-3834-40b6-aba3-730cb5bbae52	CONTENT	El avance ya incluye los objetivos y el cronograma actualizado.	2026-12-14 14:42:31.979+00
\.


--
-- Data for Name: project_files; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_files (id, project_id, file_group_id, uploaded_by, file_name, description, storage_path, mime_type, extension, size_bytes, version, is_current, created_at) FROM stdin;
30000000-0000-4000-8000-000000000001	20000000-0000-4000-8000-000000000001	40000000-0000-4000-8000-000000000001	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	informe-final-v1.pdf	Versión inicial del informe.	40000000-0000-4000-8000-000000000001.pdf	application/pdf	pdf	118	1	f	2026-12-04 14:42:31.944+00
30000000-0000-4000-8000-000000000002	20000000-0000-4000-8000-000000000001	40000000-0000-4000-8000-000000000001	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	informe-final-v2.pdf	Versión vigente del informe.	40000000-0000-4000-8000-000000000001.pdf	application/pdf	pdf	118	2	t	2026-12-06 14:42:31.952+00
30000000-0000-4000-8000-000000000003	20000000-0000-4000-8000-000000000005	40000000-0000-4000-8000-000000000002	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	avance-revision.pdf	Avance enviado a revisión.	40000000-0000-4000-8000-000000000002.pdf	application/pdf	pdf	118	1	t	2026-12-14 14:42:31.96+00
30000000-0000-4000-8000-000000000004	20000000-0000-4000-8000-000000000006	40000000-0000-4000-8000-000000000003	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	informe-con-observaciones.pdf	Documento que requiere correcciones.	40000000-0000-4000-8000-000000000003.pdf	application/pdf	pdf	118	1	t	2026-12-09 14:42:31.967+00
30000000-0000-4000-8000-000000000005	20000000-0000-4000-8000-000000000007	40000000-0000-4000-8000-000000000004	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	informe-aprobado.pdf	Documento aprobado listo para publicar.	40000000-0000-4000-8000-000000000004.pdf	application/pdf	pdf	118	1	t	2026-12-07 14:42:31.975+00
\.


--
-- Data for Name: project_invitations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_invitations (id, project_id, invited_user_id, invited_by, role, status, created_at, responded_at) FROM stdin;
d71bf9aa-5428-448c-9245-2d73de14324d	20000000-0000-4000-8000-000000000004	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	DIRECTOR	PENDING	2026-12-15 14:42:31.928+00	\N
493c7c2c-fc2d-43d9-b0d2-a6c9d9701ed7	20000000-0000-4000-8000-000000000001	24625b8d-eac0-4efc-acb3-a87677465cd1	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	COLLABORATOR	PENDING	2026-12-15 14:42:31.936+00	\N
\.


--
-- Data for Name: project_likes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_likes (project_id, user_id, created_at) FROM stdin;
20000000-0000-4000-8000-000000000001	24625b8d-eac0-4efc-acb3-a87677465cd1	2026-12-12 14:42:32.004+00
20000000-0000-4000-8000-000000000001	b6560530-3834-40b6-aba3-730cb5bbae52	2026-12-13 14:42:32.004+00
20000000-0000-4000-8000-000000000002	24625b8d-eac0-4efc-acb3-a87677465cd1	2026-12-14 14:42:32.004+00
\.


--
-- Data for Name: project_members; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_members (id, project_id, user_id, role, joined_at) FROM stdin;
04f71e5a-7d31-41fe-b924-20183fdc4a96	20000000-0000-4000-8000-000000000001	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.818+00
fedc2c7d-d470-4443-8777-e6a938422b46	20000000-0000-4000-8000-000000000002	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.83+00
7274791f-b92f-4522-bcd7-6e3adb4adad7	20000000-0000-4000-8000-000000000003	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.837+00
f222f578-f566-4306-952b-8a7e21d0888d	20000000-0000-4000-8000-000000000004	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.843+00
da5d2a0d-fc44-4f3b-bfa7-c17d29530f6c	20000000-0000-4000-8000-000000000005	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.849+00
1cf6f302-09c4-42da-9fed-e236a3c78d36	20000000-0000-4000-8000-000000000006	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.855+00
daae2362-ad0f-491f-879f-f5bd9a1e9e0f	20000000-0000-4000-8000-000000000007	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.861+00
0b4bd1a9-5922-4cb6-96e2-6e1aa5adf1f5	20000000-0000-4000-8000-000000000008	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	OWNER	2026-12-16 14:42:31.867+00
f0b3fcc0-614e-4c4c-9938-9240ded77a0c	20000000-0000-4000-8000-000000000001	b6560530-3834-40b6-aba3-730cb5bbae52	COLLABORATOR	2026-12-11 14:42:31.908+00
d8c21be8-6968-4f59-8a92-cb1b721b0673	20000000-0000-4000-8000-000000000003	b6560530-3834-40b6-aba3-730cb5bbae52	COLLABORATOR	2026-12-11 14:42:31.911+00
60f63e75-e4d3-4ae0-9ecf-43ab9a3e5d5c	20000000-0000-4000-8000-000000000005	b6560530-3834-40b6-aba3-730cb5bbae52	COLLABORATOR	2026-12-11 14:42:31.915+00
849522fe-0c2e-4fe1-8302-9338e908dca9	20000000-0000-4000-8000-000000000006	b6560530-3834-40b6-aba3-730cb5bbae52	COLLABORATOR	2026-12-11 14:42:31.92+00
35e0abf6-0d21-4fba-82cc-e65c24844187	20000000-0000-4000-8000-000000000007	b6560530-3834-40b6-aba3-730cb5bbae52	COLLABORATOR	2026-12-11 14:42:31.924+00
\.


--
-- Data for Name: project_reports; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_reports (id, project_id, reporter_id, reason, details, status, reviewed_by, reviewed_at, resolution, created_at) FROM stdin;
\.


--
-- Data for Name: project_reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_reviews (id, project_id, reviewer_id, decision, comments, created_at) FROM stdin;
418450f9-3622-468b-a735-133e2f7928e6	20000000-0000-4000-8000-000000000006	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	CHANGES_REQUESTED	Corrige la metodología y completa los anexos antes de volver a enviar.	2026-12-10 14:42:31.992+00
63ef3d9e-38c5-42ca-a595-6da7f54f7285	20000000-0000-4000-8000-000000000001	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	APPROVED	Cumple con los criterios de revisión.	2026-12-02 14:42:31.992+00
6d83abe5-8461-4a3e-8c2d-6e9519ccf46a	20000000-0000-4000-8000-000000000002	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	APPROVED	Cumple con los criterios de revisión.	2026-12-04 14:42:31.992+00
a8fff682-3743-40e2-be78-7b3b68962fa3	20000000-0000-4000-8000-000000000003	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	APPROVED	Cumple con los criterios de revisión.	2026-12-05 14:42:31.992+00
aa872efb-e0c8-4487-9084-f68fcd2b390f	20000000-0000-4000-8000-000000000007	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	APPROVED	Aprobado para publicación.	2026-12-15 14:42:31.992+00
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.projects (id, owner_id, university_id, campus_id, faculty_id, career_id, director_id, title, description, keywords, status, submitted_at, approved_at, published_at, view_count, download_count, created_at, updated_at) FROM stdin;
20000000-0000-4000-8000-000000000004	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	\N	Borrador para probar invitaciones	Proyecto en borrador sin director asignado para probar invitaciones y edición.	["Desarrollo web"]	DRAFT	\N	\N	\N	0	0	2026-12-16 14:42:31.843+00	2026-12-16 14:42:31.843+00
20000000-0000-4000-8000-000000000005	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Proyecto en revisión con director	Proyecto enviado a revisión para probar la decisión del director asignado.	["Investigación aplicada"]	IN_REVIEW	2026-12-14 14:42:31.847+00	\N	\N	0	0	2026-12-16 14:42:31.849+00	2026-12-16 14:42:31.849+00
20000000-0000-4000-8000-000000000006	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Proyecto con cambios solicitados	Proyecto con retroalimentación y una revisión que solicita correcciones.	["Desarrollo web", "Accesibilidad"]	CHANGES_REQUESTED	2026-12-09 14:42:31.853+00	\N	\N	0	0	2026-12-16 14:42:31.855+00	2026-12-16 14:42:31.855+00
20000000-0000-4000-8000-000000000007	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Proyecto aprobado listo para publicar	Proyecto aprobado que el dueño puede publicar desde su cuenta.	["Ciencia de datos"]	APPROVED	2026-12-07 14:42:31.859+00	2026-12-15 14:42:31.859+00	\N	0	0	2026-12-16 14:42:31.861+00	2026-12-16 14:42:31.861+00
20000000-0000-4000-8000-000000000008	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Proyecto oculto para probar publicación	Proyecto que fue publicado y luego ocultado por el dueño.	["Accesibilidad"]	HIDDEN	2026-11-21 14:42:31.865+00	2026-11-25 14:42:31.865+00	2026-11-27 14:42:31.865+00	0	0	2026-12-16 14:42:31.867+00	2026-12-16 14:42:31.867+00
20000000-0000-4000-8000-000000000003	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Buenas prácticas de accesibilidad web	Proyecto publicado para probar búsqueda por texto, filtros y favoritos desde otra cuenta.	["Accesibilidad", "Desarrollo web"]	PUBLISHED	2026-11-30 14:42:31.835+00	2026-12-05 14:42:31.835+00	2026-12-10 14:42:31.835+00	14	0	2026-12-16 14:42:31.837+00	2026-12-16 14:42:31.837+00
20000000-0000-4000-8000-000000000002	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	1158c139-cd4a-4507-a2d8-5432fd64256c	d680a2a0-5efa-43ba-bf14-55bf5a6eb25b	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Análisis de datos para la deserción estudiantil	Proyecto publicado de ciencia de datos con palabras clave y alcance académico diferente.	["Ciencia de datos", "Investigación aplicada"]	HIDDEN	2026-11-28 14:42:31.828+00	2026-12-04 14:42:31.828+00	2026-12-21 13:55:37.081+00	2	0	2026-12-16 14:42:31.83+00	2026-12-21 13:56:56.106+00
20000000-0000-4000-8000-000000000001	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	Plataforma de gestión de proyectos académicos	Proyecto publicado para probar el catálogo, los filtros y las interacciones de la aplicación.	["Desarrollo web", "Gestión de proyectos"]	PUBLISHED	2026-11-26 14:42:31.816+00	2026-12-02 14:42:31.816+00	2026-12-06 14:42:31.816+00	8	0	2026-12-16 14:42:31.818+00	2026-12-16 14:42:31.818+00
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.refresh_tokens (id, user_id, token_hash, expires_at, revoked_at, user_agent, ip_address, created_at) FROM stdin;
3d58db98-4685-4e5f-b002-4948247bb9ab	5d599326-f44b-4c85-94b4-0e7cedff760b	6080be39079054d7dd291d11b8ff0b7184369dfc774cff66b162080ae6998259	2026-12-23 14:43:25.19+00	2026-12-16 14:46:08.675+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-16 14:43:25.449+00
af83ac93-371b-4091-9832-6d090d6737f0	5d599326-f44b-4c85-94b4-0e7cedff760b	5a6890a7fa57a602ba945cd4b83469c2e44f98f7898ec7f57acd2ffcc57b03c1	2026-12-23 14:56:04.223+00	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-16 14:56:04.529+00
0b88fad6-542b-495f-8846-822674e5c5ad	5d599326-f44b-4c85-94b4-0e7cedff760b	34c5a43ee71e550113f7af17ab47b6f282fdc9374fe0abbaf5ff11f3711f5da5	2026-12-24 14:32:02.225+00	2026-12-17 14:48:34.603+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:32:02.467+00
c481cb19-a397-419b-8b47-a18535d601bd	5d599326-f44b-4c85-94b4-0e7cedff760b	b6af4a19edc9c3dd762039c35d5492d035d7a28bcc0b118a11422164e24956f5	2026-12-24 14:48:34.603+00	2026-12-17 14:48:37.609+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:48:34.615+00
6da55c99-3cd3-46c3-b1e6-b7d989686e5a	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	923768f97e43bc8a02b9e700f56901d60f6e8ee322ad2cbec57728c478e15c39	2026-12-24 14:52:37.201+00	2026-12-17 14:52:41.486+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:52:37.431+00
5be81b91-96f6-4eea-87d3-f449daf17f1a	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	0958378872706480a2dfc2425e7771078cd080b48d0a1e4ae0f4dc43207f489d	2026-12-24 14:52:54.574+00	2026-12-17 14:53:02.089+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:52:54.823+00
d2e80bbe-c18a-47c2-aeb5-6bac3d74df03	b6560530-3834-40b6-aba3-730cb5bbae52	c5b3afd01ac4205090fdc44e1a22fe1883b0e46dba3fbe02e5cef7fb796d4e4c	2026-12-24 14:53:12.247+00	2026-12-17 14:53:24.388+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:53:12.487+00
dbf98c75-fa07-44ab-8116-aca518ef8157	24625b8d-eac0-4efc-acb3-a87677465cd1	c041f0ed6c2c3ec0e83818ad4eca62b0e3c5e8d16384c6335693b4d8e472f70a	2026-12-24 14:53:35.147+00	2026-12-17 14:53:39.584+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:53:35.394+00
67125a41-2a82-4e38-94a6-904aa1e5c452	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	b483ec3d69751baf4d05cb10b16e1a6be37a846a01c9072f4e5ac6f7d7b733b2	2026-12-24 14:53:47.479+00	2026-12-17 14:53:57.062+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-17 14:53:47.734+00
b26df02f-5c49-4d80-9178-938e278309b2	5d599326-f44b-4c85-94b4-0e7cedff760b	61474b6cf660da945db527a5a462b27f0f06007e6281b4893ac5561c3018bb3d	2026-12-28 12:01:12.977+00	2026-12-21 12:08:12.574+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 12:01:13.207+00
9efb0531-b7da-434b-aab6-0d9f0c9432b3	7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	0132990c01facb45fcce9d36dd7373baabd77860e00f0a1d553438d0ab42cc9a	2026-12-28 12:08:31.35+00	2026-12-21 12:09:16.719+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 12:08:31.575+00
4f5f6c8e-6c80-41b0-bc39-fe5250d92a23	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	afb27fea1a93dc2ebda251c031d2702296df28c3156a7abeca33c58b96cb8c97	2026-12-28 12:14:37.67+00	2026-12-21 12:46:33.058+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 12:14:37.908+00
5d504a49-b1d6-4fac-9156-921cbeab8dbe	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	dfe9e8425227abc20997ca45d367e305fbd2b7b3548a3fdc2bacad25d6f4fea2	2026-12-28 12:46:33.058+00	2026-12-21 12:50:40.081+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 12:46:33.07+00
a0365f69-d6fa-431e-87eb-12f7e6fb5f74	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	25813a7b61fdb14c8227e2c4e3f4a04df9cc95153fd6ed31b094a757804f9b87	2026-12-28 12:50:45.348+00	2026-12-21 12:52:09.948+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 12:50:45.627+00
9d319b3c-cdf7-4c1a-bfd6-0271ae42af2e	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	6b223ae380ffacf87e82e58da3b7e3311cf758b4264be74520238f601a4d1c1b	2026-12-28 12:52:25.194+00	2026-12-21 13:06:34.223+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 12:52:25.602+00
aab28d7e-dff7-4acb-a036-f4ce942fd3e1	064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	93882d726425a9308800511f68c5616bc44a43acb853233aa131475460ccb281	2026-12-28 13:06:49.911+00	2026-12-21 13:17:29.027+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 13:06:50.2+00
3f6ee472-01b7-47c4-8db5-24ba297bac91	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	a444846dfd51b5c5a94dff804c3896f6110fc6328bf871b129fe846f25064553	2026-12-28 13:17:41.803+00	2026-12-21 13:19:04.746+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 13:17:42.058+00
2a6cacdc-0269-4118-8c96-9f5c6c0ef270	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	c8253542bee8def0038bbc3dec4dec70fbded37889f968746453748d5a33fcff	2026-12-28 13:30:18.606+00	2026-12-21 13:55:14.887+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 13:30:18.839+00
7d00875e-df11-4ea7-b4be-c4f6bbdc71ef	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	2f2d435435d9a95d6bd488ed2572329c381705fc2cef712905bd7e0a6e987616	2026-12-28 13:55:14.887+00	2026-12-21 14:14:22.763+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 13:55:14.9+00
6cb6b297-d824-44b1-b12c-7c7a52f7aea8	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	3199984a95b43716d9a71222d0e967929a93d059cc262a723cc429211400c738	2026-12-28 14:14:22.763+00	2026-12-21 14:34:49.99+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 14:14:22.798+00
eba47d52-3cce-4861-960c-06c5f6b925b4	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	664626f926d3f9ed054ddfec2db35e919b763eda58e2125c97b749d3b7804156	2026-12-28 14:34:49.99+00	2026-12-21 14:54:49.028+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 14:34:50.001+00
4c934697-75b6-491f-9b16-e963744802a6	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	1acaaa5563ca3ba56e8dbec50a7a35aa2c5eb507aa5f17c60d4d4a8da7ae56b3	2026-12-28 14:54:49.028+00	2026-12-21 14:55:42.423+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 14:54:49.098+00
6484cdd3-8c11-4284-97ab-053b68c18ab4	5d599326-f44b-4c85-94b4-0e7cedff760b	d4592a14b6af18afdcd16da44e535590ba3c275d081e9c20f307c6d833ee4d34	2026-12-28 14:57:08.93+00	2026-12-21 14:58:51.73+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 14:57:09.383+00
fe61aa64-0dea-4c74-a0dd-a6f180664328	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	dc99a387067f14ab367cf89d005c05e97d05dfeb6b2b6f86ebf9b4f5014f787d	2026-12-28 14:58:56.7+00	2026-12-21 15:18:00.454+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 14:58:57.194+00
81d54874-9e51-4cec-bff7-5e8bc0b71a14	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	44637902eeb6bb92b29a65c348d6cc7bdcfe8dd4021574dcceed70631489c7cf	2026-12-28 15:18:00.454+00	2026-12-21 15:35:17.073+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 15:18:00.476+00
653e31f0-f982-49ac-a47d-bdc14b8af246	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	f65588f0eaf90cd898452b92db7c2d32ed054c73591d1702ee7c0c8a8739b623	2026-12-28 15:35:17.073+00	2026-12-21 16:19:30.844+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 15:35:17.085+00
b85f5985-48e8-4e8c-b620-0345f1b79438	35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	0c989177978c0ebc6f56bf91dcd90fcb663c7bb2e27ad65ddc474929a878a84a	2026-12-28 16:19:30.844+00	2026-12-21 16:20:14.857+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 16:19:30.858+00
332644e3-ca5a-4ed7-9bde-b8504c91270a	5d599326-f44b-4c85-94b4-0e7cedff760b	db67ec8511328ebef70e07d273cc7cd75e0c42703d1a07d6abbd894efa1a7d55	2026-12-28 16:20:27.079+00	2026-12-21 16:37:27.343+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 16:20:27.308+00
34ec0c7e-0420-46ba-9658-f90e2630e7e2	5d599326-f44b-4c85-94b4-0e7cedff760b	ec9d6da9cda258df6c944fe72bcfa177a4aab774cd767e262481b6c59fad7045	2026-12-28 16:37:27.343+00	2026-12-21 16:44:12.152+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 16:37:27.394+00
7969e89e-cfb8-4aab-b002-23ddff17b2b2	5d599326-f44b-4c85-94b4-0e7cedff760b	07d479a7bf3e3b931b650cf09f1852b25b73ea660336efa23a769696ef550126	2026-12-28 16:44:12.152+00	2026-12-21 16:47:41.685+00	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 16:44:12.174+00
32de31c1-5de0-47d6-af33-a62e658f3ec9	5d599326-f44b-4c85-94b4-0e7cedff760b	80461a578d9e229395ae7b5d86c57da3f7d0ce043684a9b45244fdac6f8f79b7	2026-12-28 16:47:41.685+00	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	2026-12-21 16:47:41.704+00
\.


--
-- Data for Name: universities; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.universities (id, accreditation_code, name, acronym, province, city, website, status, created_at, updated_at) FROM stdin;
1c3e493f-9894-4bfa-9b45-a08af64fbc82	IDEAGORA-TEST	Universidad de Prueba IdeAgora	UTI	Pichincha	Quito	https://ideagora.test	ACTIVE	2026-12-16 14:42:31.543+00	2026-12-16 14:42:31.543+00
\.


--
-- Data for Name: university_domains; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.university_domains (id, university_id, campus_id, domain, created_at) FROM stdin;
f8f40065-287f-479a-aae0-ca1fac75af8e	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	ideagora.test	2026-12-16 14:42:31.604+00
\.


--
-- Data for Name: user_interests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_interests (user_id, interest_id, created_at) FROM stdin;
\.


--
-- Data for Name: user_suspensions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_suspensions (id, user_id, created_by, reason, starts_at, ends_at, lifted_at, lifted_by, lift_reason, created_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, email, password_hash, first_name, last_name, username, role, status, university_id, campus_id, faculty_id, career_id, phone, job_title, avatar_url, email_verified_at, failed_login_attempts, locked_until, last_login_at, created_at, updated_at) FROM stdin;
b6560530-3834-40b6-aba3-730cb5bbae52	colaborador.demo@ideagora.test	$2b$12$uGJMBjhleta6Ry0DK5C04Oa2a5MiRJh.uAR4kG0yjntYFKJ.MSkRe	Colaborador	Demo	\N	STUDENT	ACTIVE	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	\N	\N	\N	2026-12-16 14:42:31.746+00	0	\N	2026-12-17 14:53:12.247+00	2026-12-16 14:42:31.748+00	2026-12-16 14:42:31.748+00
24625b8d-eac0-4efc-acb3-a87677465cd1	lector.demo@ideagora.test	$2b$12$uGJMBjhleta6Ry0DK5C04Oa2a5MiRJh.uAR4kG0yjntYFKJ.MSkRe	Lector	Demo	\N	STUDENT	ACTIVE	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	1158c139-cd4a-4507-a2d8-5432fd64256c	d680a2a0-5efa-43ba-bf14-55bf5a6eb25b	\N	\N	\N	2026-12-16 14:42:31.752+00	0	\N	2026-12-17 14:53:35.147+00	2026-12-16 14:42:31.755+00	2026-12-16 14:42:31.755+00
7a9b2ae9-4d67-4e7b-8b6f-d8df53a5e2e5	admin.local@ideagora.test	$2b$12$uGJMBjhleta6Ry0DK5C04Oa2a5MiRJh.uAR4kG0yjntYFKJ.MSkRe	Admin	Local	\N	ADMIN_LOCAL	ACTIVE	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	\N	\N	\N	\N	\N	2026-12-16 14:42:31.734+00	0	\N	2026-12-21 12:08:31.35+00	2026-12-16 14:42:31.736+00	2026-12-16 14:42:31.736+00
064c7e34-a5f1-4bc9-b92c-eedd2217cf3c	director.demo@ideagora.test	$2b$12$uGJMBjhleta6Ry0DK5C04Oa2a5MiRJh.uAR4kG0yjntYFKJ.MSkRe	Director	Demo	\N	DIRECTOR	ACTIVE	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	\N	\N	\N	2026-12-16 14:42:31.759+00	0	\N	2026-12-21 13:06:49.911+00	2026-12-16 14:42:31.761+00	2026-12-16 14:42:31.761+00
35b1e282-c32b-4f10-acbf-7bd1d4f0eee1	estudiante.demo@ideagora.test	$2b$12$uGJMBjhleta6Ry0DK5C04Oa2a5MiRJh.uAR4kG0yjntYFKJ.MSkRe	Estudiante	Demo	\N	STUDENT	ACTIVE	1c3e493f-9894-4bfa-9b45-a08af64fbc82	3e6e7cee-cf60-4f1e-b02b-dc0bb53f52d4	2a319b28-93c7-46b9-886d-ce0bc8df5d1c	123010b2-3423-4cea-a73c-abfface0dd1f	\N	\N	\N	2026-12-16 14:42:31.741+00	0	\N	2026-12-21 14:58:56.7+00	2026-12-16 14:42:31.743+00	2026-12-16 14:42:31.743+00
5d599326-f44b-4c85-94b4-0e7cedff760b	admin.global@ideagora.test	$2b$12$uGJMBjhleta6Ry0DK5C04Oa2a5MiRJh.uAR4kG0yjntYFKJ.MSkRe	Admin	Global	\N	ADMIN_GLOBAL	ACTIVE	\N	\N	\N	\N	\N	\N	\N	2026-12-16 14:42:31.719+00	0	\N	2026-12-21 16:20:27.079+00	2026-12-16 14:42:31.725+00	2026-12-16 14:42:31.725+00
\.


--
-- Data for Name: verification_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.verification_tokens (id, user_id, type, token_hash, expires_at, used_at, created_at) FROM stdin;
\.


--
-- Name: messages_seq_seq; Type: SEQUENCE SET; Schema: nest_outbox; Owner: postgres
--

SELECT pg_catalog.setval('nest_outbox.messages_seq_seq', 1, false);


--
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 24, true);


--
-- Name: dead_letters dead_letters_pkey; Type: CONSTRAINT; Schema: nest_outbox; Owner: postgres
--

ALTER TABLE ONLY nest_outbox.dead_letters
    ADD CONSTRAINT dead_letters_pkey PRIMARY KEY (id);


--
-- Name: inbox inbox_pkey; Type: CONSTRAINT; Schema: nest_outbox; Owner: postgres
--

ALTER TABLE ONLY nest_outbox.inbox
    ADD CONSTRAINT inbox_pkey PRIMARY KEY (consumer, message_id);


--
-- Name: messages messages_id_key; Type: CONSTRAINT; Schema: nest_outbox; Owner: postgres
--

ALTER TABLE ONLY nest_outbox.messages
    ADD CONSTRAINT messages_id_key UNIQUE (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: nest_outbox; Owner: postgres
--

ALTER TABLE ONLY nest_outbox.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (seq);


--
-- Name: migrations migrations_pkey; Type: CONSTRAINT; Schema: nest_outbox; Owner: postgres
--

ALTER TABLE ONLY nest_outbox.migrations
    ADD CONSTRAINT migrations_pkey PRIMARY KEY (version);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: campuses campuses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.campuses
    ADD CONSTRAINT campuses_pkey PRIMARY KEY (id);


--
-- Name: careers careers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.careers
    ADD CONSTRAINT careers_pkey PRIMARY KEY (id);


--
-- Name: director_documents director_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.director_documents
    ADD CONSTRAINT director_documents_pkey PRIMARY KEY (id);


--
-- Name: director_profiles director_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.director_profiles
    ADD CONSTRAINT director_profiles_pkey PRIMARY KEY (id);


--
-- Name: faculties faculties_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.faculties
    ADD CONSTRAINT faculties_pkey PRIMARY KEY (id);


--
-- Name: interest_catalog interest_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interest_catalog
    ADD CONSTRAINT interest_catalog_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: project_favorites project_favorites_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_favorites
    ADD CONSTRAINT project_favorites_pkey PRIMARY KEY (project_id, user_id);


--
-- Name: project_feedback project_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_feedback
    ADD CONSTRAINT project_feedback_pkey PRIMARY KEY (id);


--
-- Name: project_files project_files_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT project_files_pkey PRIMARY KEY (id);


--
-- Name: project_invitations project_invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_invitations
    ADD CONSTRAINT project_invitations_pkey PRIMARY KEY (id);


--
-- Name: project_likes project_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_likes
    ADD CONSTRAINT project_likes_pkey PRIMARY KEY (project_id, user_id);


--
-- Name: project_members project_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_members
    ADD CONSTRAINT project_members_pkey PRIMARY KEY (id);


--
-- Name: project_reports project_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reports
    ADD CONSTRAINT project_reports_pkey PRIMARY KEY (id);


--
-- Name: project_reviews project_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT project_reviews_pkey PRIMARY KEY (id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: universities universities_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.universities
    ADD CONSTRAINT universities_pkey PRIMARY KEY (id);


--
-- Name: university_domains university_domains_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_domains
    ADD CONSTRAINT university_domains_pkey PRIMARY KEY (id);


--
-- Name: user_interests user_interests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_interests
    ADD CONSTRAINT user_interests_pkey PRIMARY KEY (user_id, interest_id);


--
-- Name: user_suspensions user_suspensions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_suspensions
    ADD CONSTRAINT user_suspensions_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification_tokens verification_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_tokens
    ADD CONSTRAINT verification_tokens_pkey PRIMARY KEY (id);


--
-- Name: dead_letters_topic_failed_at; Type: INDEX; Schema: nest_outbox; Owner: postgres
--

CREATE INDEX dead_letters_topic_failed_at ON nest_outbox.dead_letters USING btree (topic, failed_at);


--
-- Name: inbox_processed_at; Type: INDEX; Schema: nest_outbox; Owner: postgres
--

CREATE INDEX inbox_processed_at ON nest_outbox.inbox USING btree (processed_at);


--
-- Name: messages_key_seq; Type: INDEX; Schema: nest_outbox; Owner: postgres
--

CREATE INDEX messages_key_seq ON nest_outbox.messages USING btree (key, seq) WHERE (key IS NOT NULL);


--
-- Name: director_profiles_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX director_profiles_user_id_key ON public.director_profiles USING btree (user_id);


--
-- Name: interest_catalog_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX interest_catalog_name_key ON public.interest_catalog USING btree (name);


--
-- Name: ix_audit_actor; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_audit_actor ON public.audit_logs USING btree (actor_id, created_at DESC);


--
-- Name: ix_audit_entity; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_audit_entity ON public.audit_logs USING btree (entity_type, entity_id);


--
-- Name: ix_dd_profile; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_dd_profile ON public.director_documents USING btree (director_profile_id);


--
-- Name: ix_notifications_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_notifications_user ON public.notifications USING btree (user_id, read_at, created_at DESC);


--
-- Name: ix_project_favorites_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_favorites_user ON public.project_favorites USING btree (user_id);


--
-- Name: ix_project_feedback_author; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_feedback_author ON public.project_feedback USING btree (author_id);


--
-- Name: ix_project_feedback_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_feedback_project ON public.project_feedback USING btree (project_id, created_at);


--
-- Name: ix_project_files_current; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_files_current ON public.project_files USING btree (project_id, is_current);


--
-- Name: ix_project_files_uploader; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_files_uploader ON public.project_files USING btree (uploaded_by);


--
-- Name: ix_project_invitations_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_invitations_project ON public.project_invitations USING btree (project_id, status);


--
-- Name: ix_project_invitations_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_invitations_user ON public.project_invitations USING btree (invited_user_id, status);


--
-- Name: ix_project_likes_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_likes_user ON public.project_likes USING btree (user_id);


--
-- Name: ix_project_members_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_members_user ON public.project_members USING btree (user_id);


--
-- Name: ix_project_reports_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_reports_project ON public.project_reports USING btree (project_id);


--
-- Name: ix_project_reports_reporter; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_reports_reporter ON public.project_reports USING btree (reporter_id);


--
-- Name: ix_project_reports_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_reports_status ON public.project_reports USING btree (status, created_at DESC);


--
-- Name: ix_project_reviews_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_reviews_project ON public.project_reviews USING btree (project_id, created_at);


--
-- Name: ix_project_reviews_reviewer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_project_reviews_reviewer ON public.project_reviews USING btree (reviewer_id);


--
-- Name: ix_projects_director; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_projects_director ON public.projects USING btree (director_id);


--
-- Name: ix_projects_owner; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_projects_owner ON public.projects USING btree (owner_id);


--
-- Name: ix_projects_scope; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_projects_scope ON public.projects USING btree (university_id, career_id);


--
-- Name: ix_projects_status_published; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_projects_status_published ON public.projects USING btree (status, published_at DESC);


--
-- Name: ix_susp_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_susp_user ON public.user_suspensions USING btree (user_id, starts_at DESC);


--
-- Name: ix_user_interests_interest; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_user_interests_interest ON public.user_interests USING btree (interest_id);


--
-- Name: ix_users_career; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_users_career ON public.users USING btree (career_id);


--
-- Name: ix_users_faculty; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_users_faculty ON public.users USING btree (faculty_id);


--
-- Name: ix_users_university; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_users_university ON public.users USING btree (university_id, role);


--
-- Name: ix_vtokens_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_vtokens_user ON public.verification_tokens USING btree (user_id, type);


--
-- Name: refresh_tokens_token_hash_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX refresh_tokens_token_hash_key ON public.refresh_tokens USING btree (token_hash);


--
-- Name: universities_accreditation_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX universities_accreditation_code_key ON public.universities USING btree (accreditation_code);


--
-- Name: university_domains_domain_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX university_domains_domain_key ON public.university_domains USING btree (domain);


--
-- Name: uq_campuses_university_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_campuses_university_name ON public.campuses USING btree (university_id, name);


--
-- Name: uq_careers_faculty_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_careers_faculty_code ON public.careers USING btree (faculty_id, code);


--
-- Name: uq_project_files_group_version; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_project_files_group_version ON public.project_files USING btree (file_group_id, version);


--
-- Name: uq_project_members_project_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_project_members_project_user ON public.project_members USING btree (project_id, user_id);


--
-- Name: uq_universities_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_universities_name ON public.universities USING btree (name);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_username_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username);


--
-- Name: verification_tokens_token_hash_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX verification_tokens_token_hash_key ON public.verification_tokens USING btree (token_hash);


--
-- Name: audit_logs audit_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: campuses campuses_university_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.campuses
    ADD CONSTRAINT campuses_university_id_fkey FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE RESTRICT;


--
-- Name: careers careers_faculty_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.careers
    ADD CONSTRAINT careers_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES public.faculties(id) ON DELETE RESTRICT;


--
-- Name: director_documents director_documents_director_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.director_documents
    ADD CONSTRAINT director_documents_director_profile_id_fkey FOREIGN KEY (director_profile_id) REFERENCES public.director_profiles(id) ON DELETE CASCADE;


--
-- Name: director_profiles director_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.director_profiles
    ADD CONSTRAINT director_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: director_profiles director_profiles_validated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.director_profiles
    ADD CONSTRAINT director_profiles_validated_by_fkey FOREIGN KEY (validated_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: faculties faculties_campus_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.faculties
    ADD CONSTRAINT faculties_campus_id_fkey FOREIGN KEY (campus_id) REFERENCES public.campuses(id) ON DELETE RESTRICT;


--
-- Name: faculties faculties_university_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.faculties
    ADD CONSTRAINT faculties_university_id_fkey FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE RESTRICT;


--
-- Name: users fk_user_university; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_university FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE RESTRICT;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_favorites project_favorites_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_favorites
    ADD CONSTRAINT project_favorites_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_favorites project_favorites_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_favorites
    ADD CONSTRAINT project_favorites_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_feedback project_feedback_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_feedback
    ADD CONSTRAINT project_feedback_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_feedback project_feedback_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_feedback
    ADD CONSTRAINT project_feedback_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_files project_files_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT project_files_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_files project_files_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT project_files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_invitations project_invitations_invited_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_invitations
    ADD CONSTRAINT project_invitations_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_invitations project_invitations_invited_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_invitations
    ADD CONSTRAINT project_invitations_invited_user_id_fkey FOREIGN KEY (invited_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_invitations project_invitations_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_invitations
    ADD CONSTRAINT project_invitations_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_likes project_likes_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_likes
    ADD CONSTRAINT project_likes_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_likes project_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_likes
    ADD CONSTRAINT project_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_members project_members_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_members
    ADD CONSTRAINT project_members_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_members project_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_members
    ADD CONSTRAINT project_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_reports project_reports_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reports
    ADD CONSTRAINT project_reports_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_reports project_reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reports
    ADD CONSTRAINT project_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_reports project_reports_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reports
    ADD CONSTRAINT project_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: project_reviews project_reviews_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT project_reviews_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_reviews project_reviews_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_reviews
    ADD CONSTRAINT project_reviews_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: projects projects_campus_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_campus_id_fkey FOREIGN KEY (campus_id) REFERENCES public.campuses(id) ON DELETE RESTRICT;


--
-- Name: projects projects_career_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_career_id_fkey FOREIGN KEY (career_id) REFERENCES public.careers(id) ON DELETE RESTRICT;


--
-- Name: projects projects_director_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_director_id_fkey FOREIGN KEY (director_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: projects projects_faculty_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES public.faculties(id) ON DELETE RESTRICT;


--
-- Name: projects projects_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: projects projects_university_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_university_id_fkey FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE RESTRICT;


--
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: university_domains university_domains_campus_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_domains
    ADD CONSTRAINT university_domains_campus_id_fkey FOREIGN KEY (campus_id) REFERENCES public.campuses(id) ON DELETE RESTRICT;


--
-- Name: university_domains university_domains_university_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.university_domains
    ADD CONSTRAINT university_domains_university_id_fkey FOREIGN KEY (university_id) REFERENCES public.universities(id) ON DELETE RESTRICT;


--
-- Name: user_interests user_interests_interest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_interests
    ADD CONSTRAINT user_interests_interest_id_fkey FOREIGN KEY (interest_id) REFERENCES public.interest_catalog(id) ON DELETE CASCADE;


--
-- Name: user_interests user_interests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_interests
    ADD CONSTRAINT user_interests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_suspensions user_suspensions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_suspensions
    ADD CONSTRAINT user_suspensions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: user_suspensions user_suspensions_lifted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_suspensions
    ADD CONSTRAINT user_suspensions_lifted_by_fkey FOREIGN KEY (lifted_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: user_suspensions user_suspensions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_suspensions
    ADD CONSTRAINT user_suspensions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: users users_campus_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_campus_id_fkey FOREIGN KEY (campus_id) REFERENCES public.campuses(id) ON DELETE RESTRICT;


--
-- Name: users users_career_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_career_id_fkey FOREIGN KEY (career_id) REFERENCES public.careers(id) ON DELETE RESTRICT;


--
-- Name: users users_faculty_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES public.faculties(id) ON DELETE RESTRICT;


--
-- Name: verification_tokens verification_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_tokens
    ADD CONSTRAINT verification_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 8XF5Ri0O8YBhvi96n7GMUkt0rW3aNebf2k28R6dDDNOdPOeN5VutRe57Ol9eA9H

