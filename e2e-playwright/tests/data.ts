/** Accounts and records created by scripts/seed_qa.py in amblema---backend. */
export const SUPERADMIN = { email: 'qa-superadmin@example.invalid', password: 'QaAdm26!' };

/** Static routes of the side menu (src/app/pages/pages-menu.ts). */
export const MENU_ROUTES: { name: string; path: string }[] = [
  { name: 'dashboard', path: '/pages/dashboard' },
  { name: 'admin-users', path: '/pages/admin-users' },
  { name: 'permissions', path: '/pages/permissions' },
  { name: 'coordinators-users', path: '/pages/coordinators-users' },
  { name: 'sponsors-users', path: '/pages/sponsors-users' },
  { name: 'schools-users', path: '/pages/schools-users' },
  { name: 'requests-project', path: '/pages/requests/project-requests' },
  { name: 'requests-creation', path: '/pages/requests/creation-requests' },
  { name: 'requests-validate-information', path: '/pages/requests/requests-validate-information' },
  { name: 'requests-amblema-confirmation', path: '/pages/requests/amblema-confirmation-request' },
  { name: 'content-web-home', path: '/pages/content/web/home' },
  { name: 'content-web-about-us', path: '/pages/content/web/about-us' },
  { name: 'content-web-sponsors', path: '/pages/content/web/sponsors' },
  { name: 'content-web-coordinators', path: '/pages/content/web/coordinators' },
  { name: 'content-web-blog', path: '/pages/content/web/blog' },
  { name: 'content-steps-sponsor', path: '/pages/content/steps/sponsor' },
  { name: 'content-steps-coordinator', path: '/pages/content/steps/coordinator' },
  { name: 'content-steps-school', path: '/pages/content/steps/school' },
  { name: 'peca-setting-goals', path: '/pages/content/peca-setting/goals' },
  { name: 'peca-setting-environmental-project', path: '/pages/content/peca-setting/environmental-project' },
  { name: 'peca-setting-activity-strategies', path: '/pages/content/peca-setting/activity-strategies' },
  { name: 'peca-setting-admin-lapses', path: '/pages/content/peca-setting/admin-lapses' },
  { name: 'peca-setting-admin-year', path: '/pages/content/peca-setting/admin-year' },
  { name: 'peca-setting-olympics-history', path: '/pages/content/peca-setting/olympics-history' },
  { name: 'peca-setting-specialty', path: '/pages/content/peca-setting/specialty' },
  { name: 'peca-setting-work-position', path: '/pages/content/peca-setting/work-position' },
  { name: 'peca-setting-yearbook-order', path: '/pages/content/peca-setting/yearbook-order' },
  { name: 'content-learning', path: '/pages/content/learning' },
  { name: 'projects', path: '/pages/projects' },
  { name: 'report-diagnostic', path: '/pages/report/diagnostic-report' },
  { name: 'report-peca', path: '/pages/report/peca-report' },
  { name: 'report-sponsor', path: '/pages/report/sponsor-report' },
  { name: 'report-coordinator', path: '/pages/report/coordinator-report' },
  { name: 'report-school', path: '/pages/report/school-report' },
  { name: 'report-teacher', path: '/pages/report/teacher-report' },
  { name: 'report-math-olympics', path: '/pages/report/math-olympics-report' },
  { name: 'report-enrolled-schools', path: '/pages/report/enrolled-schools-report' },
  { name: 'report-sponsor-status', path: '/pages/report/sponsor-status' },
];

/**
 * Map positions seeded by scripts/seed_qa.py (`school_coordinate` and `request_coordinate`).
 * The backend returns them as `{latitude, longitude}` and the frontend passes them to
 * Google Maps unchanged.
 */
export const SEED_MAP = {
  /** First school, «U.E. Los Samanes»: school_coordinate(1). */
  school: { name: 'U.E. Los Samanes', position: { lat: 10.07, lng: -69.34 } },
  /** Second seeded school («U.E. Simón Rodríguez»): school_coordinate(2). */
  secondSchool: { name: 'U.E. Simón Rodríguez', position: { lat: 10.08, lng: -69.35 } },
  /** School contact request and find-school request: request_coordinate. */
  requests: {
    projectSchool: 'U.E. Contacto Escuela',
    /** The creation-requests list shows the requested type, not the school name. */
    creationSchool: 'Escuela',
    position: { lat: 10.1, lng: -69.4 },
  },
};

/**
 * Yearbook approval request and custom PECA activity seeded by scripts/seed_qa.py
 * (`request_yearbook` and `create_custom_activity`), both on «U.E. Los Samanes».
 */
export const SEED_YEARBOOK = {
  /** Type label of the request in "Validar información". */
  type: 'Anuario',
  /** Lapse 1 areas with a diagnostic analysis, so each shows its bar chart. */
  areas: ['Lectura', 'Matemáticas', 'Lógica'],
};

/** Lapse 1 custom activity: 1 of 2 checklist items ticked (50 %) in Los Samanes. */
export const SEED_CUSTOM_ACTIVITY = 'Huerto escolar';
