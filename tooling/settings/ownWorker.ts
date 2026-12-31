////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const OWN_WORKER = {
  'tests/backend/database/phone/PhoneDatabase.test.ts': 'Postgres is replaced by one that finds its extension',
  'tests/backend/entrypoints/worker/worker.backup.test.ts': 'Postgres is replaced by one that finds its extension',
  'tests/backend/database/phone/SafeOpfsFS.pool.test.ts': 'it opens databases of its own on a disk that breaks',
  'tests/backend/database/phone/SafeOpfsFS.test.ts': 'it opens databases of its own on a disk that breaks',
  'tests/frontend/services/api/apiRequest.test.ts': 'the engine is started, which happens once and is remembered',
  'tests/frontend/services/phone/PhoneAutoBackup.test.ts':
    'the engine is started, which happens once and is remembered',
  'tests/frontend/services/phone/PhoneScale.test.ts': 'what the phone said first is remembered by the module',
  'tests/frontend/features/shell/services/ShellPhoneReminders.test.ts':
    'what the phone said first is remembered by the module',
} as const
