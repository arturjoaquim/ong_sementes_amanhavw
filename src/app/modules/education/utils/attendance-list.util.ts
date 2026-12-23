import { environment } from '../../../../environments/environment';
import { WorkshopService } from '../services/workshop.service';
import { WorkshopSession } from '../types/workshop.type';

const S3_URL_PATTERN = /\.s3([.-][a-z0-9-]+)?\.amazonaws\.com/i;
const HTTP_URL_PATTERN = /^https?:\/\//i;

/**
 * Extracts a user-facing Portuguese error message from an HTTP error response
 * for expected business/validation statuses, falling back to a generic message otherwise.
 */
export function extractApiErrorMessage(err: any, fallback: string): string {
  const status = err?.status;
  const backendMessage = err?.error?.message;
  if (
    typeof backendMessage === 'string' &&
    backendMessage.trim().length > 0 &&
    status !== 500 &&
    status !== 0
  ) {
    return backendMessage.trim();
  }
  return fallback;
}

/**
 * Downloads the session attendance list via presigned S3 URL from the backend,
 * or opens legacy non-S3 external links in a new tab.
 */
export function downloadSessionAttendanceList(
  workshopService: WorkshopService,
  session: WorkshopSession,
  onError?: (message: string) => void
): void {
  const link = session.attendanceListLink;
  if (!link) {
    return;
  }

  const isLegacyExternalUrl = HTTP_URL_PATTERN.test(link) && !S3_URL_PATTERN.test(link);
  if (isLegacyExternalUrl) {
    window.open(link, '_blank', 'noopener,noreferrer');
    return;
  }

  workshopService.downloadSessionAttendanceList(session.id).subscribe({
    next: (res) => {
      if (!res?.url) {
        return;
      }

      const targetUrl = res.url.startsWith('/')
        ? `${environment.apiUrl}${res.url}`
        : res.url;
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    },
    error: (err) => {
      console.error('Erro ao baixar lista de presença', err);
      onError?.(extractApiErrorMessage(err, 'Erro ao baixar lista de presença.'));
    },
  });
}
