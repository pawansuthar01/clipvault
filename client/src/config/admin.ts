export const ADMIN_EMAIL = 'paw.kum.2111@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === ADMIN_EMAIL;
}

