# Mengaktifkan database pesanan

Website sudah memakai Project URL dan publishable key project Supabase ProDigiStore.
Jalankan SQL schema satu kali supaya tabel dan akses pesanan siap.

1. Buka project Supabase ProDigiStore.
2. Pilih **SQL Editor** di sidebar, lalu **New query**.
3. Buka `schema.sql` di folder ini, salin seluruh isinya, lalu tempel ke query.
4. Tekan **Run**.
5. Buka **Table Editor** → tabel **orders** untuk melihat pesanan yang masuk.

Toko hanya dapat membuat pesanan baru. Pencarian status memakai nomor invoice acak;
daftar lengkap serta data kontak pelanggan hanya tersedia di dashboard Supabase.
Status pembayaran bisa diperbarui dari Table Editor setelah pembayaran diverifikasi.

Jangan pernah menambahkan `service_role` atau `secret` key ke file website.
