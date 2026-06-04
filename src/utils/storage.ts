/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Warga, SuratPengantar, Mutasi, User } from '../types';
import { INITIAL_WARGA, INITIAL_SURAT, INITIAL_MUTASI, USERS, hashPassword } from '../data';

export { hashPassword };

export async function initializeDatabase() {
  if (!localStorage.getItem('warga_data')) {
    localStorage.setItem('warga_data', JSON.stringify(INITIAL_WARGA));
  }
  if (!localStorage.getItem('surat_data')) {
    localStorage.setItem('surat_data', JSON.stringify(INITIAL_SURAT));
  }
  if (!localStorage.getItem('mutasi_data')) {
    localStorage.setItem('mutasi_data', JSON.stringify(INITIAL_MUTASI));
  }
  
  if (!localStorage.getItem('users_data')) {
    // Hash default passwords for seeds
    const seededUsers: User[] = [
      {
        ...USERS[0],
        salt: 'salt_admin_123',
        passwordHash: await hashPassword('wilayah123', 'salt_admin_123')
      },
      {
        ...USERS[1],
        salt: 'salt_rt01_123',
        passwordHash: await hashPassword('rt01rt01', 'salt_rt01_123')
      },
      {
        ...USERS[2],
        salt: 'salt_rt02_123',
        passwordHash: await hashPassword('rt02rt02', 'salt_rt02_123')
      }
    ];
    localStorage.setItem('users_data', JSON.stringify(seededUsers));
  }
}

export function getWargaList(): Warga[] {
  const data = localStorage.getItem('warga_data');
  return data ? JSON.parse(data) : [];
}

export function saveWargaList(wargaList: Warga[]) {
  localStorage.setItem('warga_data', JSON.stringify(wargaList));
}

export function getSuratList(): SuratPengantar[] {
  const data = localStorage.getItem('surat_data');
  return data ? JSON.parse(data) : [];
}

export function saveSuratList(suratList: SuratPengantar[]) {
  localStorage.setItem('surat_data', JSON.stringify(suratList));
}

export function getMutasiList(): Mutasi[] {
  const data = localStorage.getItem('mutasi_data');
  return data ? JSON.parse(data) : [];
}

export function saveMutasiList(mutasiList: Mutasi[]) {
  localStorage.setItem('mutasi_data', JSON.stringify(mutasiList));
}

export function getUsersList(): User[] {
  const data = localStorage.getItem('users_data');
  return data ? JSON.parse(data) : [];
}

export function saveUsersList(usersList: User[]) {
  localStorage.setItem('users_data', JSON.stringify(usersList));
}

// Calculate Age from birthDate string
export function calculateAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}
