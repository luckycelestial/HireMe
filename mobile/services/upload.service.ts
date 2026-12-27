import { api } from '../lib/api';

export interface UploadResponse {
  url: string;
  fileAssetId?: string;
  storageProvider?: string;
  originalFilename?: string;
}

export const uploadService = {
  uploadCV: async (
    file: { uri: string; name: string; mimeType?: string },
    replaceFileId?: string
  ): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('cv', {
      uri: file.uri,
      name: file.name || 'resume.pdf',
      type: file.mimeType || 'application/pdf',
    } as unknown as Blob);

    if (replaceFileId) {
      formData.append('replaceFileId', replaceFileId);
    }

    const res = await api.post('/upload/cv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data as UploadResponse;
  },
};
