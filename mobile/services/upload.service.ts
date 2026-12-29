import { Platform } from 'react-native';
import { api } from '../lib/api';

export interface UploadResponse {
  url: string;
  fileAssetId?: string;
  storageProvider?: string;
  originalFilename?: string;
}

export const uploadService = {
  uploadImage: async (
    file: { uri: string; name: string; mimeType?: string; webFile?: File },
    replaceFileId?: string
  ): Promise<UploadResponse> => {
    const formData = new FormData();

    if (Platform.OS === 'web' && file.webFile) {
      formData.append('image', file.webFile);
    } else {
      formData.append('image', {
        uri: file.uri,
        name: file.name || 'avatar.jpg',
        type: file.mimeType || 'image/jpeg',
      } as unknown as Blob);
    }

    if (replaceFileId) {
      formData.append('replaceFileId', replaceFileId);
    }

    const res = await api.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data as UploadResponse;
  },

  uploadCv: async (
    file: { uri: string; name: string; mimeType?: string; webFile?: File },
    replaceFileId?: string
  ): Promise<UploadResponse> => {
    const formData = new FormData();

    if (Platform.OS === 'web' && file.webFile) {
      formData.append('cv', file.webFile);
    } else {
      formData.append('cv', {
        uri: file.uri,
        name: file.name || 'resume.pdf',
        type: file.mimeType || 'application/pdf',
      } as unknown as Blob);
    }

    if (replaceFileId) {
      formData.append('replaceFileId', replaceFileId);
    }

    const res = await api.post('/upload/cv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data as UploadResponse;
  },
};
