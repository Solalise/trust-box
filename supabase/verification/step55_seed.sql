-- STEP 5.5: MANUAL SQL Editor execution only, development project only.
-- Not a migration. Synthetic bytes are NOT valid encrypted files or RSA envelopes.
-- Replace the three UUID placeholders below with dedicated Auth test user UUIDs.
-- Never paste passwords/JWTs here. Existing IDs cause failure; no upsert/delete.
begin;
do $$
declare
    alice uuid := 'b9b86c7d-9068-4805-a647-bf89b2bc05e7';
    bob uuid := '8fa4a41f-d206-45a4-856e-04a4c7ca65dc';
    charlie uuid := '19dc69c1-14ca-4e1d-b1d7-6026d2ec20e4';
    f constant uuid := '55b05500-0000-4000-8000-000000000001';
    u constant uuid := '55b05500-0000-4000-8000-000000000002';
begin
    if alice = bob or alice = charlie or bob = charlie
       or (select count(*) from auth.users where id in (alice,bob,charlie)) <> 3 then
        raise exception 'Three distinct existing Auth test accounts required';
    end if;
    insert into public.files
        (id,owner_id,status,plain_size,chunk_count,metadata_envelope,manifest,
         manifest_bytes,manifest_sha256,signature,signer_user_id,signer_key_version,completed_at)
    values (f,alice,'ready',1,1,'{"step55_fixture":"trustbox-step55-v1"}',
            '{"synthetic":true}',decode('01','hex'),decode(repeat('33',32),'hex'),
            decode(repeat('44',384),'hex'),alice,'step55-alice-v1',now());
    insert into public.file_chunks(file_id,chunk_index,object_key,cipher_size,iv,cipher_sha256)
    values(f,0,'trustbox-step55-v1/final/0',1,decode(repeat('55',12),'hex'),decode(repeat('66',32),'hex'));
    insert into public.file_permissions(file_id,user_id,encrypted_fek,recipient_key_version,granted_by)
    values(f,alice,decode(repeat('11',384),'hex'),'step55-alice-v1',alice),
          (f,bob,decode(repeat('22',384),'hex'),'step55-bob-v1',alice);
    -- A synthetic open session linked to this file is solely for RLS coverage.
    -- Cross-table completion consistency is not implemented until later steps.
    insert into public.upload_sessions(id,file_id,owner_id,expires_at)
    values(u,f,alice,now()+interval '1 day');
    insert into public.upload_chunks(upload_id,chunk_index,staging_object_key)
    values(u,0,'trustbox-step55-v1/staging/0');
end $$;
commit;
