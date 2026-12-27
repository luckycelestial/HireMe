# Google Drive Storage Setup & Deployment Guide (HireMe)

HireMe supports **Google Drive API v3** as its primary file storage provider while keeping **legacy Cloudinary** records working seamlessly.

## Folder Hierarchy

When Google Drive is enabled, files are organized lazily inside `GOOGLE_DRIVE_ROOT_FOLDER_ID`:

```text
HireMe/
  Resumes/
    candidate_<id>/
  ProfileImages/
    candidate_<id>/
  CompanyAssets/
    company_<id>/
```

## Environment Variables (`server/.env` / Cloud Run Secrets)

| Variable | Required | Description |
|---|---|---|
| `GOOGLE_DRIVE_AUTH_MODE` | Yes | `service_account` (recommended for Cloud Run + Shared Drive) or `oauth` |
| `GOOGLE_DRIVE_ROOT_FOLDER_ID` | Yes | Root Google Drive folder ID (or Shared Drive ID) |
| `GOOGLE_DRIVE_SHARED_DRIVE_ID` | Optional | Shared Drive ID when using a Google Workspace Shared Drive |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Service Account | Service account client email |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Service Account | Private key (with `\n` escaped in single-line env vars) |
| `GOOGLE_CLIENT_ID` | OAuth | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | OAuth | Google OAuth 2.0 Client Secret |
| `GOOGLE_REFRESH_TOKEN` | OAuth | Google OAuth 2.0 Refresh Token |
| `GOOGLE_DRIVE_DELETE_MODE` | Optional | `trash` (default, soft delete) or `delete` |

> **Security:** Never expose any of the above variables in `client/.env` or `VITE_*` variables. All uploads, downloads, and Drive auth run strictly server-side.

## Security & Access Control

- **Resumes (`category: 'resume'`)** are **never** made public in Google Drive. Downloads stream through `GET /api/upload/files/:id` with `Authorization: Bearer <token>` and enforce:
  - Candidate can access only their own resume.
  - Employer can access a resume only when the candidate has an active (non-withdrawn, non-rejected) application to one of the employer's jobs.
  - Admin can access any resume.
- **Avatars & Company Logos** stream through `GET /api/upload/files/:id` with public cache headers (`Cache-Control: public, max-age=3600`).
- **Safe Replacement:** `replaceFileInDrive` uploads the new file first and only soft-deletes (trashes) the old file after the upload succeeds.

## Google Cloud Run Deployment Notes

1. Store `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (or OAuth secrets) in **GCP Secret Manager** and mount as environment variables on the Cloud Run service.
2. Share the target Shared Drive / root folder with `GOOGLE_SERVICE_ACCOUNT_EMAIL` (Content Manager role).
3. Keep legacy `CLOUDINARY_*` env vars configured if existing users still have historical Cloudinary URLs.
