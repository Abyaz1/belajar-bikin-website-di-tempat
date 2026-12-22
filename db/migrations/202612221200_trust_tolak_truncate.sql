-- TRUNCATE tidak melewati trigger baris maupun RLS, jadi penegakan append-only
-- di 202609181300 dan 202609181303 tidak menangkapnya. app_rw memang tidak
-- pernah diberi hak TRUNCATE; trigger ini menahan pemilik tabel dan superuser
-- yang salah perintah. Pemilik tabel tetap bisa mematikan trigger, karena itu
-- aplikasi tidak boleh tersambung sebagai pemilik.

create trigger audit_event_tolak_truncate
  before truncate on audit_event
  for each statement execute function trust_deny_mutation();

create trigger provenance_check_tolak_truncate
  before truncate on provenance_check
  for each statement execute function trust_deny_mutation();

create trigger observation_tolak_truncate
  before truncate on observation
  for each statement execute function trust_deny_mutation();

create trigger draft_suggestion_tolak_truncate
  before truncate on draft_suggestion
  for each statement execute function trust_deny_mutation();
