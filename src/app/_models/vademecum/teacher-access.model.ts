/** Padrón de docentes con acceso a Vademécum (/vademecum/admin/teachers). */

export type TeacherAccessOrigin = 'enrollment' | 'external';
export type TeacherAccountStatus = 'unregistered' | 'pending' | '1' | '2';

export interface TeacherAccessSchool {
  id: string;
  name: string;
  code: string | null;
  grades: string[];
}

export interface TeacherAccessRecord {
  email: string;
  firstName: string;
  lastName: string;
  cardId: string | null;
  phone: string | null;
  origin: TeacherAccessOrigin;
  schools: TeacherAccessSchool[];
  accountId: string | null;
  accountStatus: TeacherAccountStatus;
  lastLoginAt: string | null;
  authorizedAt: string | null;
}

export interface TeacherAccessFilters {
  schoolYearId: string | null;
  origin: TeacherAccessOrigin | null;
  schoolId: string | null;
  q: string;
}

export const TEACHER_ACCOUNT_STATUS_LABELS: { [key in TeacherAccountStatus]: string } = {
  unregistered: 'Sin registrar',
  pending: 'Pendiente',
  '1': 'Activa',
  '2': 'Inactiva',
};
