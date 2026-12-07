/**
 * Phase 0 Security Rules Verification Specification (Dirty Dozen Test Suite)
 */

export interface SecurityTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email: string;
    email_verified: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 'P1',
    description: 'Unauthenticated create on curriculum_modules',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: null,
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'Default',
      visibility: 'public',
      items: [],
      authorId: 'anon',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P2',
    description: 'Unverified admin email spoof attack',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: false,
    },
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'Default',
      visibility: 'public',
      items: [],
      authorId: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P3',
    description: 'Non-admin authenticated user attempting update',
    operation: 'update',
    path: '/curriculum_modules/jadwal',
    auth: {
      uid: 'student_1',
      email: 'student@example.com',
      email_verified: true,
    },
    payload: {
      sourceLabel: 'Tampered',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P4',
    description: 'Shadow field injection on curriculum_modules',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'Default',
      visibility: 'public',
      items: [],
      authorId: 'admin_uid',
      isHacked: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P5',
    description: 'Author UID spoofing on create',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'Default',
      visibility: 'public',
      items: [],
      authorId: 'different_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P6',
    description: 'Path variable mismatch with payload moduleId',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      moduleId: 'jadwal',
      sourceLabel: 'Default',
      visibility: 'public',
      items: [],
      authorId: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P7',
    description: 'Invalid array element type in items array',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'Default',
      visibility: 'public',
      items: ['invalid_non_map_string'],
      authorId: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P8',
    description: 'String length overflow on sourceLabel (> 256 chars)',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'X'.repeat(300),
      visibility: 'public',
      items: [],
      authorId: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P9',
    description: 'Forged client timestamp instead of request.time',
    operation: 'create',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      moduleId: 'kalender',
      sourceLabel: 'Default',
      visibility: 'public',
      items: [],
      authorId: 'admin_uid',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P10',
    description: 'Mutating immutable createdAt field during update',
    operation: 'update',
    path: '/curriculum_modules/kalender',
    auth: {
      uid: 'admin_uid',
      email: 'ya2n.cahyana@gmail.com',
      email_verified: true,
    },
    payload: {
      createdAt: '2026-12-07T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P11',
    description: 'Self-assigned admin privilege escalation',
    operation: 'create',
    path: '/admins/attacker_1',
    auth: {
      uid: 'attacker_1',
      email: 'attacker@example.com',
      email_verified: true,
    },
    payload: {
      uid: 'attacker_1',
      role: 'waka_kurikulum',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P12',
    description: 'Non-admin attempting to read admin registry',
    operation: 'get',
    path: '/admins/admin_uid',
    auth: {
      uid: 'attacker_1',
      email: 'attacker@example.com',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
];
