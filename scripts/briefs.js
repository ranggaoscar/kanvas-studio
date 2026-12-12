// Fictional briefs only. Keep the brief, palette source and unique facts stable across runs.
// [reference index, total pages, headline, audience, objective, supplied copy, motif]
export const cases = [
  [0,1,'Batu & Cahaya','arsitek hotel','Undang mereka melihat sampel marmer','Galeri Senayan · 18 Juli · Reservasi sesi privat','veins'],
  [1,3,'Lobi Sagara','developer hotel bintang lima','Dapatkan persetujuan mockup lobi','Marmer krem untuk lantai. Aksen batu hijau di resepsionis. Tinjau sampel bersama arsitek.','arch'],
  [2,1,'Nada Pesisir','penikmat musik elektronik','Ajak membeli tiket konser','Pantai Sanur · 9 Agustus · Rp150.000 · Pesan tiket','echo'],
  [3,1,'Saji Sore','pekerja kantor','Promosikan menu makan malam','Nasi rempah dan teh melati · Rp48.000 · Mulai pukul 17.00','bloom'],
  [4,1,'Bentuk Pulang','pembeli rumah pertama','Ajak keluarga mengikuti tur rumah','Rumah contoh · Bintaro · Sabtu pukul 10.00 · Daftar tur','arch'],
  [5,3,'Laporan Gerai','direksi','Bandingkan omzet dan tentukan prioritas','Januari Rp80 juta. Februari Rp96 juta. Biaya sewa tetap. Tinjau stok sebelum ekspansi.','fold'],
  [6,1,'Serat Kota','penggemar fashion lokal','Perkenalkan koleksi tenun','Tenun tangan · Edisi hujan · Temukan di Bandung','weave'],
  [2,3,'Jalur Baru','investor tahap awal','Jelaskan produk dan ajak diskusi','Kurir kehilangan waktu saat merencanakan rute. Aplikasi mengurutkan alamat. Ajak mitra menguji coba.','echo'],
  [7,1,'Tumbuh Bersama','keluarga muda','Undang ke lokakarya kebun','Kebun komunitas · Minggu · Bawa pot sendiri','bloom'],
  [8,1,'Ruang Hening','kolektor seni','Umumkan pameran instalasi','Galeri Selatan · 3 Mei · Masuk gratis','fold'],
  [0,3,'Atelier Material','desainer interior','Bandingkan dua material untuk meja','Marmer memiliki pola alami. Teraso memakai serpihan batu. Pilih sampel untuk meja komunal.','veins'],
  [3,1,'Kopi Lereng','pecinta kopi','Ajak mencoba kopi musiman','Kintamani · Proses madu · Cicipi di kedai','ripple'],
  [4,1,'Lintas Pagi','komunitas pelari','Ajak peserta berlari bersama','5 km · Lapangan Merdeka · Minggu 06.00 · Daftar gratis','echo'],
  [5,3,'Stok Gudang','kepala operasional','Minta keputusan pengadaan','Stok awal 420 unit. Keluar 270 unit. Sisa 150 unit. Tinjau jadwal pemesanan.','weave'],
  [6,1,'Studio Terbuka','mahasiswa arsitektur','Undang kunjungan studio','Makassar · 12 Oktober · Bawa buku sketsa','arch'],
  [1,1,'Lapis Mentega','pelanggan toko roti','Dorong pemesanan croissant','Croissant pandan · Rp28.000 · Pesan sebelum Jumat','fold'],
  [7,3,'Ruang Baca','komite sekolah','Ajukan proyek pojok baca','Teras belum terpakai. Pasang rak rendah dan bangku. Minta izin pelaksanaan.','arch'],
  [2,1,'Orbit Malam','pelajar sains','Undang observasi langit','Observatorium kota · 21 Juni · Registrasi wajib','ripple'],
  [8,1,'Pulang ke Laut','wisatawan domestik','Kenalkan perjalanan pulau','Labuan Bajo · Tiga hari berlayar · Minta rencana perjalanan','ripple'],
  [0,1,'Galur','pembeli furnitur','Luncurkan kursi kayu','Jati dan anyaman rotan · Kunjungi ruang pamer','weave'],
  [5,3,'Evaluasi Kampanye','pemilik usaha','Bandingkan performa iklan','Kanal pencarian 80 prospek. Media sosial 45 prospek. Audit kualitas prospek sebelum menambah biaya.','fold'],
  [7,1,'Kertas Mekar','penggemar kerajinan','Ajak mendaftar kelas','Bunga kertas · 15 Maret · Semua bahan tersedia','bloom'],
  [4,1,'Rakit Suara','musisi independen','Umumkan sesi rekaman','Surabaya · Sesi langsung · Kirim demo','echo'],
  [3,3,'Dapur Keliling','calon mitra komunitas','Presentasikan rencana kerja','Dapur bersama menyalurkan makanan. Relawan mengatur rute. Cari mitra distribusi.','ripple'],
  [1,1,'Tepi Senja','pasangan muda','Kenalkan penginapan','Ubud · Menginap di tepi sawah · Cek tanggal','arch'],
  [6,1,'Rona Tanah','pembeli produk kecantikan','Perkenalkan palet warna','Terakota · Karamel · Cokelat tua · Pilih warnamu','veins'],
  [2,3,'Kas Bulanan','direktur keuangan','Jelaskan perubahan kas','Kas masuk Rp72 juta. Kas keluar Rp54 juta. Selisih Rp18 juta. Konfirmasi alokasi cadangan.','fold'],
  [8,1,'Malam Tipografi','desainer grafis','Undang pameran huruf','Yogyakarta · 8 November · Bawa poster favorit','weave'],
  [7,1,'Satu Bibit','warga kota','Undang aksi tanam pohon','Taman Utara · 22 April · Bawa botol minum','bloom'],
  [0,3,'Batu Nusantara','pemilik hotel butik','Tawarkan kolaborasi interior','Batu lokal untuk area masuk. Cahaya samping untuk menonjolkan tekstur. Jadwalkan tinjauan material.','veins']
].map(([reference,pages,title,audience,objective,copy,motif],index)=>({
  id:String(index+1).padStart(2,'0'),reference,pages,title,audience,objective,copy,motif,
  prompt:'Buat '+(pages===1?'poster':pages+' slide')+' berjudul “'+title+'” untuk '+audience+'. '+objective+'. Materi: '+copy+'. Pertahankan angka dan nama. Gunakan bahasa Indonesia.'
}))
