-- Catatan sementara untuk membatasi pembuatan sesi anonim per alamat jaringan.
-- Tanpa batas ini C1 (kontribusi per sesi) bisa diputar dengan meminta sesi baru.
--
-- Sengaja BUKAN di audit_event: jejak audit terbuka untuk publik dan permanen,
-- jadi tidak boleh memuat apa pun yang berasal dari alamat IP. Yang disimpan di
-- sini hanya HMAC alamatnya, dan barisnya dihapus begitu lewat jendela satu jam,
-- saat ada pembuatan sesi berikutnya. Karena itu inilah satu-satunya tabel yang
-- boleh dihapus app_rw.

create table sesi_baru (
  id          bigint generated always as identity primary key,
  jaringan    text not null check (length(jaringan) = 43),
  dibuat_pada timestamptz not null default now()
);

comment on column sesi_baru.jaringan is
  'HMAC-SHA256 (base64url) dari alamat jaringan. Tidak pernah alamat aslinya.';

create index sesi_baru_jaringan_idx on sesi_baru (jaringan, dibuat_pada);

revoke all on sesi_baru from public;
grant select, insert, delete on sesi_baru to app_rw;
