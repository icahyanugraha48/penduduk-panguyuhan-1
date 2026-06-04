/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RekamMedis {
  golonganDarah: 'A' | 'B' | 'AB' | 'O' | '-';
  riwayatPenyakit: string[];
  catatanAlergi: string;
}

export interface HistoriKependudukan {
  id: string;
  tanggal: string;
  kegiatan: string;
  keterangan: string;
  petugas: string;
}

export interface Warga {
  id: string;
  nik: string;
  noKK: string; // Nombor Kartu Keluarga
  nama: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  agama: string;
  statusPerkawinan: 'Belum Kawin' | 'Kawin' | 'Cerai Hidup' | 'Cerai Mati';
  pekerjaan: string;
  pendidikanTerakhir: string;
  kewarganegaraan: 'WNI' | 'WNA';
  alamat: string;
  rt: string; // e.g. "01", "02"
  rw: string; // e.g. "02"
  hubunganKeluarga: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Orang Tua' | 'Lainnya';
  disabilitas: 'Tidak Ada' | 'Fisik' | 'Netra' | 'Rungu/Wicara' | 'Mental' | 'Intelektual';
  statusKependudukan: 'Aktif' | 'Pindah' | 'Meninggal';
  rekamMedis: RekamMedis;
  historiKependudukan: HistoriKependudukan[];
}

export interface SuratPengantar {
  id: string;
  nomorSurat: string;
  nikWarga: string;
  namaWarga: string;
  rt: string;
  rw: string;
  keperluan: string;
  keteranganTambahan?: string;
  tanggalPengajuan: string; // YYYY-MM-DD
  status: 'Diproses' | 'Disetujui' | 'Ditolak';
  ditandatanganiOleh?: string;
  jabatanPenandatangan?: string;
  catatanPetugas?: string;
}

export type TipeMutasi = 'Masuk' | 'Pindah' | 'Lahir' | 'Wafat';

export interface Mutasi {
  id: string;
  tipe: TipeMutasi;
  tanggalKejadian: string;
  nik: string;
  nama: string;
  rt: string;
  rw: string;
  keterangan: string; // e.g., "Pindah ke Bandung", "Meninggal sakit usia lanjut", "Lahir di RS Kasih Ibu"
  tanggalCatat: string;
  petugasPencatat: string;
}

export type PeranUser = 'Admin' | 'Operator';

export interface HakAkses {
  tambahEditWarga: boolean;
  hapusWarga: boolean;
  kelolaSurat: boolean;
  kelolaMutasi: boolean;
}

export interface User {
  id: string;
  username: string;
  nama: string;
  peran: PeranUser;
  rt?: string; // empty means "All" or "Wilayah Head"
  rw?: string;
  hakAkses: HakAkses;
  isActive: boolean;
  passwordHash: string; // Simulated SHA-256 string for strong security
  salt: string;
}

export interface AuthSession {
  user: {
    id: string;
    username: string;
    nama: string;
    peran: PeranUser;
    rt?: string;
    rw?: string;
    hakAkses: HakAkses;
  };
  token: string;
}
