-- pgTAP: user blocks are owned by the blocker, mutual for visibility, and audited.
-- File: supabase/tests/user_blocks.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.user_blocks_authenticate_as(p_user_id UUID)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', p_user_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
END;
$$;
GRANT USAGE ON SCHEMA tests TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA tests TO authenticated;

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'block-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'block-alice@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'block-bob@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000c4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'block-carol@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000c1', 'founder', 'Block Founder', '{"*"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000c2', 'student', 'Alice Blocker', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000c3', 'student', 'Bob Blocked', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000c4', 'student', 'Carol Other', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

DELETE FROM public.user_blocks
WHERE blocker_id IN (
  'aaaaaaaa-0000-0000-0000-0000000000c2',
  'aaaaaaaa-0000-0000-0000-0000000000c3',
  'aaaaaaaa-0000-0000-0000-0000000000c4'
);
DELETE FROM public.admin_audit_log
WHERE target_type = 'user_block';

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c2'::UUID);

INSERT INTO public.user_blocks (blocker_id, blocked_id, reason)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000c2', 'aaaaaaaa-0000-0000-0000-0000000000c3', 'testing');

SELECT is(
  (SELECT COUNT(*)::int FROM public.user_blocks),
  1,
  'A user can create a block'
);

SELECT is(
  public.is_blocked_between('aaaaaaaa-0000-0000-0000-0000000000c2', 'aaaaaaaa-0000-0000-0000-0000000000c3'),
  true,
  'The helper sees the block from the blocker side'
);

SELECT is(
  public.is_blocked_between('aaaaaaaa-0000-0000-0000-0000000000c3', 'aaaaaaaa-0000-0000-0000-0000000000c2'),
  true,
  'The helper sees the block from the blocked side'
);

SELECT is(
  public.i_blocked_user('aaaaaaaa-0000-0000-0000-0000000000c3'),
  true,
  'The caller can ask whether they blocked one user'
);

SELECT is(
  public.i_blocked_user('aaaaaaaa-0000-0000-0000-0000000000c4'),
  false,
  'The caller can see they did not block someone else'
);

SELECT throws_ok(
  $$ INSERT INTO public.user_blocks (blocker_id, blocked_id)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000c2', 'aaaaaaaa-0000-0000-0000-0000000000c2') $$,
  '42501',
  NULL,
  'A user cannot block themselves'
);

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.user_blocks),
  0,
  'The blocked person cannot read the block row'
);

DELETE FROM public.user_blocks
WHERE blocker_id = 'aaaaaaaa-0000-0000-0000-0000000000c2';

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c2'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.user_blocks),
  1,
  'The blocked person cannot delete the blocker row'
);

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c3'::UUID);

SELECT throws_ok(
  $$ INSERT INTO public.user_blocks (blocker_id, blocked_id)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000c2', 'aaaaaaaa-0000-0000-0000-0000000000c4') $$,
  '42501',
  NULL,
  'A user cannot create a block for someone else'
);

SELECT throws_ok(
  $$ INSERT INTO public.user_blocks (blocker_id, blocked_id)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000c3', 'aaaaaaaa-0000-0000-0000-0000000000c2') $$,
  '23505',
  NULL,
  'The reciprocal block is rejected as a duplicate pair'
);

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.user_blocks),
  1,
  'A founder can read all blocks'
);

SELECT is(
  (SELECT target_label FROM public.admin_audit_log WHERE action = 'user_block.created' ORDER BY id DESC LIMIT 1),
  'Alice Blocker blocked Bob Blocked',
  'The block audit row carries readable names'
);

DELETE FROM public.user_blocks
WHERE blocker_id = 'aaaaaaaa-0000-0000-0000-0000000000c2';

SELECT is(
  (SELECT COUNT(*)::int FROM public.user_blocks),
  1,
  'A founder cannot delete someone else''s block'
);

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c2'::UUID);

DELETE FROM public.user_blocks
WHERE blocker_id = 'aaaaaaaa-0000-0000-0000-0000000000c2';

SELECT is(
  (SELECT COUNT(*)::int FROM public.user_blocks),
  0,
  'The blocker can remove their own block'
);

SELECT is(
  public.is_blocked_between('aaaaaaaa-0000-0000-0000-0000000000c2', 'aaaaaaaa-0000-0000-0000-0000000000c3'),
  false,
  'Removing the block clears the helper'
);

SELECT tests.user_blocks_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000c1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.admin_audit_log WHERE target_type = 'user_block'),
  2,
  'Create and delete both leave audit rows'
);

SELECT is(
  (SELECT action FROM public.admin_audit_log WHERE target_type = 'user_block' ORDER BY id DESC LIMIT 1),
  'user_block.deleted',
  'The last block audit row is the removal'
);

SELECT * FROM finish();
ROLLBACK;
