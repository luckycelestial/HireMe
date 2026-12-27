import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  uploadFileToDrive,
  downloadFileFromDrive,
  deleteFileFromDrive,
  replaceFileInDrive,
} from '../services/storage/google-drive.storage.js';
import { resetFolderCache } from '../services/storage/folder-manager.js';
import { GoogleDriveQuotaError, withDriveRetry } from '../services/storage/google-drive.client.js';
import { validateFileContent } from '../utils/fileValidator.js';

const MOCK_CONFIG = {
  authMode: 'service_account',
  rootFolderId: 'root_folder_123',
  sharedDriveId: 'shared_drive_123',
  serviceAccountEmail: 'sa@example.iam.gserviceaccount.com',
  serviceAccountPrivateKey: 'mock-key',
  deleteMode: 'trash',
};

const createMockDrive = (overrides = {}) => {
  const createdFolders = [];
  const createdFiles = [];
  const trashedIds = [];
  const deletedIds = [];
  let idCounter = 1;

  const files = {
    list: async () => ({ data: { files: [] } }),
    create: async (params) => {
      const id = `drive_id_${idCounter++}`;
      const name = params.requestBody?.name;
      const mimeType = params.requestBody?.mimeType || params.media?.mimeType;
      if (mimeType === 'application/vnd.google-apps.folder') {
        createdFolders.push({ id, name, parents: params.requestBody?.parents });
      } else {
        createdFiles.push({ id, name, mimeType, parents: params.requestBody?.parents });
      }
      return {
        data: {
          id,
          name,
          mimeType,
          size: 1024,
          parents: params.requestBody?.parents,
        },
      };
    },
    get: async (params) => {
      if (params.alt === 'media') {
        const { Readable } = await import('node:stream');
        return { data: Readable.from(Buffer.from('%PDF-1.4 mock')) };
      }
      return {
        data: {
          id: params.fileId,
          name: 'resume.pdf',
          mimeType: 'application/pdf',
          size: 1024,
          parents: ['owner_folder'],
          trashed: false,
        },
      };
    },
    update: async (params) => {
      if (params.requestBody?.trashed) trashedIds.push(params.fileId);
      return { data: { id: params.fileId, trashed: true } };
    },
    delete: async (params) => {
      deletedIds.push(params.fileId);
      return { data: {} };
    },
    ...overrides,
  };

  return {
    drive: { files },
    state: { createdFolders, createdFiles, trashedIds, deletedIds },
  };
};

describe('Google Drive Storage Service (Mocked)', () => {
  beforeEach(() => {
    resetFolderCache();
  });

  it('uploads a PDF resume into HireMe/Resumes/candidate_<id>/', async () => {
    const { drive, state } = createMockDrive();
    const res = await uploadFileToDrive({
      userId: '507f1f77bcf86cd799439011',
      userRole: 'candidate',
      category: 'resume',
      originalFilename: 'My Resume.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 hello'),
      driveOverride: drive,
      configOverride: MOCK_CONFIG,
    });

    assert.ok(res.driveFileId);
    assert.deepEqual(
      state.createdFolders.map((f) => f.name),
      ['HireMe', 'Resumes', 'candidate_507f1f77bcf86cd799439011']
    );
    assert.equal(state.createdFiles[0].name, 'My Resume.pdf');
  });

  it('rejects invalid file magic bytes and oversized files', async () => {
    await assert.rejects(
      () => validateFileContent(Buffer.from('NOT_A_PDF_FILE'), 'cv'),
      /Unable to determine file type|Invalid file content/
    );

    await assert.rejects(
      () => validateFileContent(Buffer.alloc(6 * 1024 * 1024), 'cv'),
      /File too large/
    );

    await assert.rejects(
      () => validateFileContent(Buffer.alloc(3 * 1024 * 1024), 'image'),
      /File too large/
    );
  });

  it('retries transient Drive 503 errors and throws GoogleDriveQuotaError on storageQuotaExceeded', async () => {
    let attempts = 0;
    const result = await withDriveRetry(async () => {
      attempts += 1;
      if (attempts < 2) {
        const err = new Error('Temporary 503');
        err.status = 503;
        throw err;
      }
      return 'ok';
    }, 3, 10);
    assert.equal(result, 'ok');
    assert.equal(attempts, 2);

    await assert.rejects(
      () =>
        withDriveRetry(async () => {
          const err = new Error('Quota exceeded');
          err.errors = [{ reason: 'storageQuotaExceeded' }];
          throw err;
        }),
      GoogleDriveQuotaError
    );
  });

  it('replaces a file safely: trashes old file only after new upload succeeds', async () => {
    const { drive, state } = createMockDrive();
    const res = await replaceFileInDrive({
      oldDriveFileId: 'old_drive_file_1',
      userId: '507f1f77bcf86cd799439011',
      userRole: 'candidate',
      category: 'resume',
      originalFilename: 'Updated.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 new'),
      driveOverride: drive,
      configOverride: MOCK_CONFIG,
    });

    assert.ok(res.driveFileId);
    assert.deepEqual(state.trashedIds, ['old_drive_file_1']);
    assert.equal(state.deletedIds.length, 0);
  });

  it('preserves old file when replacement upload fails', async () => {
    const { drive, state } = createMockDrive({
      create: async (params) => {
        if (params.requestBody?.mimeType === 'application/vnd.google-apps.folder') {
          return { data: { id: 'folder_1', name: params.requestBody.name } };
        }
        throw new Error('Drive API failure during upload');
      },
    });

    await assert.rejects(() =>
      replaceFileInDrive({
        oldDriveFileId: 'old_drive_file_keep',
        userId: '507f1f77bcf86cd799439011',
        userRole: 'candidate',
        category: 'resume',
        originalFilename: 'Broken.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4 broken'),
        driveOverride: drive,
        configOverride: MOCK_CONFIG,
      })
    );

    assert.equal(state.trashedIds.length, 0);
    assert.equal(state.deletedIds.length, 0);
  });

  it('soft-deletes files via Trash by default and streams private downloads', async () => {
    const { drive, state } = createMockDrive();
    await deleteFileFromDrive('file_to_trash', undefined, drive, MOCK_CONFIG);
    assert.deepEqual(state.trashedIds, ['file_to_trash']);
    assert.equal(state.deletedIds.length, 0);

    const downloaded = await downloadFileFromDrive('file_to_stream', drive);
    assert.equal(downloaded.metadata.name, 'resume.pdf');
    assert.ok(downloaded.stream);
  });
});

describe('Secure File & Legacy Cloudinary Authorization', () => {
  const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

  const jsonFetch = async (path, options = {}) => {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    const body = await res.json().catch(() => null);
    return { status: res.status, body };
  };

  it('blocks unauthenticated and unauthorized resume access', async () => {
    // Unauthenticated access to non-existent/private FileAsset ID returns 404 or 401
    const unauth = await fetch(`${BASE_URL}/upload/files/000000000000000000000000`);
    assert.equal(unauth.status, 404);

    // Candidate cannot access another candidate's legacy Cloudinary CV
    const candLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'ayse@jobboard.com', password: 'Demo123!' }),
    });
    const candToken = candLogin.body.data.accessToken;

    const otherCand = await jsonFetch(
      '/upload/cv/signed-url?publicId=jobboard/cvs/cv_000000000000000000000000_1700000000',
      { headers: { Authorization: `Bearer ${candToken}` } }
    );
    assert.equal(otherCand.status, 403);

    // Employer cannot access unrelated candidate's CV
    const compLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'technova@jobboard.com', password: 'Demo123!' }),
    });
    const compToken = compLogin.body.data.accessToken;

    const unrelated = await jsonFetch(
      '/upload/cv/signed-url?publicId=jobboard/cvs/cv_000000000000000000000000_1700000000',
      { headers: { Authorization: `Bearer ${compToken}` } }
    );
    assert.equal(unrelated.status, 403);
  });
});
