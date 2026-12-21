# Staff lifecycle · rollout and rollback

## What changes

[20261221000300_staff_lifecycle.sql](../supabase/migrations/20261221000300_staff_lifecycle.sql) follows the foundation and catalog group migrations. It adds a revision column, an owner-only schema with RLS on its invitation, serialization and event tables, a membership trigger and one restricted command function. The existing public policies, self-read, business role checks, Auth settings and customer identities stay in place. No seed or bootstrap is required.

The Node API validates the bearer with Auth and supplies the resulting UUID. Only service_role can execute the RPC through PostgREST. Its pinned-search-path definer checks the current administrator inside the serialized transaction. Acceptance instead requires the bound user, confirmed email, current invitation proof, generation, expiry and an active administrator as issuer. Access to the service key is equivalent to trusted backend access. Do not give it to portal users.

Concurrent writers update a common guard row before checking membership. The trigger covers changes and deletions including Auth hard-delete cascades. It does not protect against privileged TRUNCATE, disabled triggers, Auth bans or loss of mailbox access. Maintain two independent active administrators. The ordinary business audit trigger remains in place. Use the private lifecycle events for the verified human actor behind service calls.

## Local verification

Use Node 24 from the website root. Docker and hosted credentials are unnecessary. These commands install temporary tools outside the application dependency tree. Reserve port 56579.

```powershell
$tools = Join-Path $env:TEMP ("restgro-pg-" + [guid]::NewGuid())
npm install --prefix $tools embedded-postgres@19.0.0-beta.20 pg@8.23.1 --no-audit --no-fund
node supabase/tests/run-local.mjs $tools
```

The runner initializes disposable PostgreSQL with simulated Auth columns and roles, applies the ordered migrations, then runs [baseline RLS](../supabase/tests/restgro_rls.sql), [staff tests](../supabase/tests/staff_lifecycle.sql) and the [two-connection races](../supabase/tests/staff-race.mjs). The race fixtures commit only inside that disposable cluster. Never execute these fixture files on hosted data. Repeat on the target PostgreSQL version in an isolated Supabase environment before release.

## Manual rollout

1. In the existing project, verify the first two migrations and compare the definitions of staff_members, its self-read policy, restgro_is_admin and audit triggers with the repository. Confirm Auth users have email_confirmed_at, deleted_at and is_sso_user columns. Confirm an active administrator can sign in and the owner has an independent recovery path. Verify a restorable backup.
2. Test the change in isolation. For a manually maintained project, use the Supabase SQL Editor as project owner, paste **only the full new migration** and run it once. For CLI-managed history, use your existing migration workflow after confirming only version 20261221000300 is pending. Do not use both paths. Stop on drift, a failed migration or unexpected pending versions.
3. Verify the following read-only checks. Expect three true RLS flags, false, false, true for execute privileges, and at least one active admin.

```sql
select relname, relrowsecurity from pg_class
where relnamespace='restgro_staff'::regnamespace and relkind='r';
select has_function_privilege('anon','public.restgro_staff_command(uuid,text,uuid,jsonb)','execute'),
       has_function_privilege('authenticated','public.restgro_staff_command(uuid,text,uuid,jsonb)','execute'),
       has_function_privilege('service_role','public.restgro_staff_command(uuid,text,uuid,jsonb)','execute');
select count(*) from public.staff_members where role='admin' and is_active;
```

4. Follow the [portal setup and acceptance checks](../../restgro-admin/README.md). Confirm that ordinary website reads still work. Keep the staff endpoint private until verification succeeds.

## Rollback without data loss

1. Disable the /api/staff reverse proxy and stop the staff process. Preserve access to the project owner account. Restore the previous portal build and retain the existing website build.
2. If database containment is needed, apply a separately reviewed forward migration revoking RPC execution from service_role. The emergency statement is `revoke execute on function public.restgro_staff_command(uuid,text,uuid,jsonb) from service_role;`. Recheck the three privileges. Do not remove the self-read policy, revision column, guard, ledger or event history.
3. Review lifecycle events for changes made since rollout. Disabling the API does not undo memberships. Correct individual memberships by verified UUID through owner-authorized actions, preserving an active administrator. Cancel outstanding invitations before re-enabling or keep the service off until all outstanding invite lifetimes have elapsed. A generated Auth link alone cannot activate membership. Never delete shared customer accounts to roll back staff access.
4. Recheck administrator login, public visibility, inactive-user denial and audit continuity. Fix forward with a new migration, regrant only the service role if revoked and retest before reopening. Never replay seed, bootstrap or historical migrations.
