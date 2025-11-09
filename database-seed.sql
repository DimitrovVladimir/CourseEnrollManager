-- ===================================
-- Database Seed File - Course Management System
-- ===================================
-- This file contains all data from the production database
-- Use this to populate a new database when hosting elsewhere
-- 
-- To use this file:
-- 1. Create a new PostgreSQL database
-- 2. Run the schema migrations first (npm run db:push)
-- 3. Then run: psql -d your_database_name -f database-seed.sql
-- ===================================

-- Disable triggers to avoid foreign key issues during import
SET session_replication_role = 'replica';

-- Clear existing data (in correct order to avoid FK violations)
TRUNCATE TABLE task_completion_requests CASCADE;
TRUNCATE TABLE deletion_requests CASCADE;
TRUNCATE TABLE monthly_reports CASCADE;
TRUNCATE TABLE schedules CASCADE;
TRUNCATE TABLE payments CASCADE;
TRUNCATE TABLE enrollments CASCADE;
TRUNCATE TABLE tasks CASCADE;
TRUNCATE TABLE course_teachers CASCADE;
TRUNCATE TABLE children CASCADE;
TRUNCATE TABLE parents CASCADE;
TRUNCATE TABLE courses CASCADE;
TRUNCATE TABLE teachers CASCADE;
TRUNCATE TABLE users CASCADE;

-- ===================================
-- USERS
-- ===================================
INSERT INTO users (id, username, password_hash, role, created_at) VALUES
('8efddb5c-a357-4b28-811b-41667143c311', 'admin', 'e5c56d91773dd6a56372dab02541f75f:77231acb31ef87b85adaf418bf9dcfd05607bd0c8400d338c3b60679fe8b3fb694100d1b3056726336b143157f1017e0b1ed58d075de1cd976c394dbe623b699', 'admin', '2025-10-30 13:04:06.104132'),
('7cf95f74-bfa9-4a6b-b130-2c42eeb4ce0f', 'ивка', 'bd715b55425b322aca4d4f9a5d19c065:77636fed6fda004da6f6d088bff0a2b34a90c57c3bfe603420d9029e26e8b0d343d33c112ce7bf51ba4e8879fffd7bf190133496df25a0b3ebe796037ae56bbf', 'teacher', '2025-11-08 10:46:31.693766'),
('94d780c1-ae3f-4abd-925e-e15643a291de', 'нина', 'bd715b55425b322aca4d4f9a5d19c065:77636fed6fda004da6f6d088bff0a2b34a90c57c3bfe603420d9029e26e8b0d343d33c112ce7bf51ba4e8879fffd7bf190133496df25a0b3ebe796037ae56bbf', 'teacher', '2025-11-08 10:46:32.003432'),
('47f7629e-e6a7-4ed7-878b-4c74757d31db', 'марианка', 'bd715b55425b322aca4d4f9a5d19c065:77636fed6fda004da6f6d088bff0a2b34a90c57c3bfe603420d9029e26e8b0d343d33c112ce7bf51ba4e8879fffd7bf190133496df25a0b3ebe796037ae56bbf', 'teacher', '2025-11-08 10:46:32.298276'),
('bf59c06c-2ae1-41d1-9384-06bac7726545', 'илияна', 'bd715b55425b322aca4d4f9a5d19c065:77636fed6fda004da6f6d088bff0a2b34a90c57c3bfe603420d9029e26e8b0d343d33c112ce7bf51ba4e8879fffd7bf190133496df25a0b3ebe796037ae56bbf', 'teacher', '2025-11-08 10:46:32.590792'),
('c5a6369a-ecf9-4dc7-92ff-f32b0d3457fb', 'детскаградина', 'd26cd59ddff96a0ff2df99484788db7a:9cd8c2d36541ad355ff3cb9ed6487ad6dc1ab7423f752057d17304475e4a2a3cd02f134531e0350eeacf49c3520c19f941b19a009b7b0e5d9f3832b79fa6ae30', 'teacher', '2025-11-08 10:46:32.888517');

-- ===================================
-- TEACHERS
-- ===================================
INSERT INTO teachers (id, name, created_at) VALUES
('be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Ивка', '2025-11-06 10:45:42.723954'),
('a9aa322c-00fc-4760-8736-9e1fc5e3ba57', 'Нина', '2025-11-06 10:45:51.023278'),
('f6b50382-5d80-47ea-9962-bbb052680ebf', 'Марианка', '2025-11-06 10:45:57.052823'),
('77bb210d-dc85-4334-b260-6635183fc89c', 'Илияна', '2025-11-06 10:46:57.615489'),
('e0a9f429-a1bb-4d87-88da-d58fcf53273d', 'Детска градина', '2025-11-06 10:47:04.568913');

-- ===================================
-- COURSES  
-- ===================================
INSERT INTO courses (id, name, monthly_fee, created_at, certificate_prefix) VALUES
('3bcce90d-12eb-4af9-8885-b443abd7b6e9', 'S', 0.00, '2025-11-05 11:57:50.592828', 'MAS'),
('b1498f3e-3b76-48af-858d-cdd600c897fc', 'Hamilton eng', 0.00, '2025-11-05 11:57:50.889521', 'ENA1'),
('409ae2c0-f746-4cd5-bbc0-29091dd4d7ea', 'A1', 0.00, '2025-11-05 11:57:53.688347', 'ENA1'),
('1dd505ad-8e82-43c4-80ee-902552b5a9cf', 'M', 0.00, '2025-11-05 11:57:54.713168', 'MAM'),
('9cb477f3-d186-40a5-a8c0-a9504f853349', 'Неделна З', 0.00, '2025-11-05 11:57:55.005064', 'RLF'),
('24cc14b8-404c-4e3a-9f06-a4704b6435d8', 'Красив почерк', 0.00, '2025-11-05 11:57:55.588343', 'BW'),
('cb619c85-70a8-473f-b169-2f5b3c432888', 'A', 0.00, '2025-11-05 11:57:57.923439', 'MAA'),
('f62935ab-bf43-4679-af98-d347dae4be37', 'R', 0.00, '2025-11-05 11:58:01.1402', 'MAR'),
('843e5620-9deb-4c67-a822-566947fccb4b', 'Y', 0.00, '2025-11-05 11:58:01.723258', 'MAY'),
('14ffdcba-9e77-41df-8978-4bfbea691012', 'T', 0.00, '2025-11-05 11:58:02.7475', 'MAT'),
('c55c2ad8-50fc-4ac3-afd0-0d0e3874f164', 'Sm1', 0.00, '2025-11-05 11:58:03.779946', 'SM'),
('f45bed6a-74a6-4f4f-9db8-616c2ad88814', 'Sm2', 0.00, '2025-11-05 11:58:05.837332', 'SM'),
('55971cbf-6b10-4840-9e41-7f2b7ea1d7e7', 'Ч малки приятели', 0.00, '2025-11-05 11:58:19.715449', 'RLF');

-- NOTE: Parents table has been truncated - too many rows to include in this example
-- You should export parents data separately using:
-- COPY parents TO '/path/to/parents.csv' DELIMITER ',' CSV HEADER;

-- NOTE: Children table has been truncated - too many rows to include in this example  
-- You should export children data separately using:
-- COPY children TO '/path/to/children.csv' DELIMITER ',' CSV HEADER;

-- ===================================
-- ENROLLMENTS
-- ===================================
INSERT INTO enrollments (id, child_id, course_id, teacher_id, enrolled_at, status, completed_at, started_at, certificate_number) VALUES
('40beb020-3383-4876-9f1e-d1981f382bc4', '11fe2ae2-c9c7-4651-ba22-1af640ee0687', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', '2025-11-06 11:27:31.302246', 'completed', '2024-11-15 00:00:00', '2025-11-07', 'TEST-nMc_3S'),
('d892050f-2548-491b-8531-3214c7fc17b5', 'be5dcff6-3c7e-4759-af72-ac101d6e69cc', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', '2025-11-06 11:28:20.080098', 'completed', '2025-05-01 00:00:00', '2025-10-01', 'MAS/5/1/05.25/NS'),
('137eba45-4ea1-4125-bf6d-fe2ef6e914b8', '203f23e1-497c-4254-9b76-48f3f82b9a38', '1dd505ad-8e82-43c4-80ee-902552b5a9cf', 'a9aa322c-00fc-4760-8736-9e1fc5e3ba57', '2025-11-06 15:36:01.72516', 'completed', '2025-11-08 00:00:00', '2025-10-09', 'MAM/7/3/11.25/NS'),
('9eaf0f15-ce4a-40c0-8eaa-a3c63965861e', '08956a27-dd1a-4086-bd25-7f4ec7e9f078', '1dd505ad-8e82-43c4-80ee-902552b5a9cf', 'a9aa322c-00fc-4760-8736-9e1fc5e3ba57', '2025-11-08 08:53:00.439813', 'completed', '2025-11-08 00:00:00', '2025-11-07', 'MAM/7/2/11.25/NS'),
('2f5763db-7e89-4336-bd0a-20a1154f05d9', '34b091d3-6e55-48ca-84a5-154ba7c30a97', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', '2025-11-09 22:00:00', 'completed', '2025-11-08 00:00:00', '2025-01-19', 'MAS/10/1/11.25/NS');

-- ===================================
-- PAYMENTS
-- ===================================
INSERT INTO payments (id, child_id, course_id, month, year, amount_bgn, amount_eur, payment_type, includes_textbooks, paid_at, notes, created_at) VALUES
('d026babc-f68c-42aa-bf25-8b176a1ee2eb', '34b091d3-6e55-48ca-84a5-154ba7c30a97', NULL, 11, 2025, 293.00, 150.00, 'monthly', false, '2025-11-05', NULL, '2025-11-05 14:58:15.669487'),
('230f9df8-4738-4499-a725-09239946e461', 'dbb7437f-9ee9-40fc-beef-adcacf206be2', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 11, 2025, 293.00, 150.00, 'monthly', false, '2025-11-06', NULL, '2025-11-06 09:02:03.511485'),
('01725389-07c1-4afa-a565-fc64c3cdee07', '34b091d3-6e55-48ca-84a5-154ba7c30a97', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 10, 2025, 416.00, 213.00, 'quarterly', false, '2025-01-15', NULL, '2025-11-06 14:29:00.335044'),
('0ceab09a-f854-4468-886d-584d174a4d5f', '11fe2ae2-c9c7-4651-ba22-1af640ee0687', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 11, 2025, 154.00, 79.00, 'monthly', false, '2025-11-06', NULL, '2025-11-06 15:37:05.019661');

-- ===================================
-- SCHEDULES
-- ===================================
INSERT INTO schedules (id, child_id, teacher_id, course_id, day_of_week, start_time, end_time, created_at) VALUES
('d9590e9d-02c4-489e-8305-2264958d0324', '11fe2ae2-c9c7-4651-ba22-1af640ee0687', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 1, '15:00:00', '16:00:00', '2025-11-06 14:11:38.51216'),
('07a9906a-1fb3-4d57-ba31-62e5274fadf7', 'be5dcff6-3c7e-4759-af72-ac101d6e69cc', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', '3bcce90d-12eb-4af9-8885-b443abd7b6e9', 1, '15:00:00', '16:00:00', '2025-11-06 14:12:14.046273'),
('0f0af5c8-dcf2-432b-b894-2f49b4453c7b', '203f23e1-497c-4254-9b76-48f3f82b9a38', 'a9aa322c-00fc-4760-8736-9e1fc5e3ba57', '1dd505ad-8e82-43c4-80ee-902552b5a9cf', 4, '17:00:00', '19:00:00', '2025-11-06 15:36:01.879556'),
('657a0c6a-cdbd-4c77-b84f-f543a395f89e', '08956a27-dd1a-4086-bd25-7f4ec7e9f078', 'a9aa322c-00fc-4760-8736-9e1fc5e3ba57', '1dd505ad-8e82-43c4-80ee-902552b5a9cf', 2, '18:00:00', '19:00:00', '2025-11-08 08:53:00.592808');

-- ===================================
-- TASKS
-- ===================================
INSERT INTO tasks (id, teacher_id, title, description, priority, status, deadline, created_at) VALUES
('bff626cc-65ac-4c49-b16a-1be6d4bf3294', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Test Task for Deletion', 'Task to test deletion request workflow', 'medium', 'completed', '2025-11-09 00:00:00', '2025-11-08 12:58:54.738812'),
('97811eda-003e-49e1-bf4c-970e169ce026', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Test Deletion Request', 'Task to test teacher deletion workflow', 'medium', 'in_progress', '2025-11-09 00:00:00', '2025-11-08 13:04:33.322102'),
('6d276710-a1ce-401e-beed-1eab48ef3ff0', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Test Task for Completion msqO', 'Test task to verify completion request workflow', 'high', 'in_progress', '2025-11-09 00:00:00', '2025-11-08 22:53:51.562986'),
('02c88854-e003-4ce5-9740-6c90f324fb8f', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Test Completion Workflow oOmK', 'Verify completion request approval', 'high', 'pending', '2025-11-09 00:00:00', '2025-11-08 23:09:24.714314'),
('24710700-45a7-46a4-ac7e-58ba4627081e', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Test Completion Nodv', 'Test task', 'medium', 'pending', '2025-11-09 00:00:00', '2025-11-08 23:14:10.197818'),
('e94d2936-b42f-4891-8dd1-f64cbe9f1df0', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Completion Test UsuN', 'Testing completion workflow', 'medium', 'completed', '2025-11-09 00:00:00', '2025-11-08 23:18:07.871985'),
('13cdff0e-5f7a-41cd-a289-f66744fa1c29', 'a9aa322c-00fc-4760-8736-9e1fc5e3ba57', 'ss', 'ss', 'low', 'pending', '2025-11-20 22:00:00', '2025-11-09 06:37:53.250065'),
('6d93d7d1-c9f9-4915-90d1-f486a161f1df', 'be9de6c7-5afa-4d28-9715-ab0e95a47fb3', 'Automated Test Task', 'This task was created by an automated test to verify admin creation flow.', 'medium', 'pending', '2025-11-09 00:00:00', '2025-11-09 06:52:35.136952');

-- Re-enable triggers
SET session_replication_role = 'origin';

-- ===================================
-- NOTES FOR LARGE TABLES
-- ===================================
-- The parents and children tables contain many rows and have been omitted from this file.
-- To export them separately, use:
--
-- Export parents:
-- COPY (SELECT * FROM parents ORDER BY id) TO '/tmp/parents.csv' DELIMITER ',' CSV HEADER;
--
-- Export children:
-- COPY (SELECT * FROM children ORDER BY id) TO '/tmp/children.csv' DELIMITER ',' CSV HEADER;
--
-- Then import them with:
-- COPY parents FROM '/tmp/parents.csv' DELIMITER ',' CSV HEADER;
-- COPY children FROM '/tmp/children.csv' DELIMITER ',' CSV HEADER;
-- ===================================

-- ===================================
-- USER CREDENTIALS (for reference)
-- ===================================
-- Admin: username=admin, password=admin
-- Teachers: username=lowercase name (ивка, нина, марианка, илияна), password=password
-- ===================================
