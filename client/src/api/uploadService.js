import axiosInstance from './axiosInstance';

export const uploadCV = (file, replaceFileId) => {
  const formData = new FormData();
  formData.append('cv', file);
  if (replaceFileId) formData.append('replaceFileId', replaceFileId);
  return axiosInstance
    .post('/upload/cv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((res) => res.data);
};

export const uploadImage = (file, replaceFileId) => {
  const formData = new FormData();
  formData.append('image', file);
  if (replaceFileId) formData.append('replaceFileId', replaceFileId);
  return axiosInstance
    .post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((res) => res.data);
};

export const deleteFile = (publicId, resourceType) =>
  axiosInstance
    .delete('/upload', { data: { publicId, resourceType } })
    .then((res) => res.data);

export const getSignedCvUrl = (publicId) =>
  axiosInstance
    .get('/upload/cv/signed-url', { params: { publicId } })
    .then((res) => res.data);

export const extractCvPublicId = (cvUrl) => {
  if (!cvUrl || typeof cvUrl !== 'string') return null;
  const match = cvUrl.match(/\/(jobboard\/cvs\/cv_[a-f0-9]{24}_[^/?#.]+)/i);
  return match ? match[1] : null;
};

export const extractDriveFileAssetId = (url) => {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/api(?:\/v1)?\/upload\/files\/([a-f0-9]{24})/i);
  return match ? match[1] : null;
};

export const openSignedCv = async (cvUrl) => {
  if (!cvUrl) return;

  // Google Drive FileAsset endpoint — fetch with Authorization header as Blob
  const driveAssetId = extractDriveFileAssetId(cvUrl);
  if (driveAssetId) {
    const res = await axiosInstance.get(`/upload/files/${driveAssetId}`, {
      responseType: 'blob',
    });
    const blobUrl = URL.createObjectURL(res.data);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    return;
  }

  // Legacy Cloudinary signed URL
  const publicId = extractCvPublicId(cvUrl);
  if (!publicId) {
    window.open(cvUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  try {
    const res = await getSignedCvUrl(publicId);
    const signedUrl = res?.data?.signedUrl || res?.signedUrl || cvUrl;
    window.open(signedUrl, '_blank', 'noopener,noreferrer');
  } catch {
    window.open(cvUrl, '_blank', 'noopener,noreferrer');
  }
};
