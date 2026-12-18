import { WorkshopService } from '../services/workshop.service';
import { WorkshopSession } from '../types/workshop.type';

const S3_URL_PATTERN = /\.s3([.-][a-z0-9-]+)?\.amazonaws\.com/i;
const HTTP_URL_PATTERN = /^https?:\/\//i;

function extractFilenameFromContentDisposition(
  header: string | null,
  fallbackName: string
): string {
  if (!header) {
    return fallbackName;
  }

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8Match?.[1]) {
    const rawName = utf8Match[1].trim();
    try {
      return decodeURIComponent(rawName);
    } catch {
      return rawName;
    }
  }

  const asciiMatch = /filename="?([^";]+)"?/i.exec(header);
  if (asciiMatch?.[1]) {
    return asciiMatch[1].trim();
  }

  return fallbackName;
}

/**
 * Downloads the session attendance list from the backend/S3, or opens legacy
 * non-S3 external links in a new tab.
 */
export function downloadSessionAttendanceList(
  workshopService: WorkshopService,
  session: WorkshopSession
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
    next: (response) => {
      const blob = response.body;
      if (!blob) {
        return;
      }

      const contentDisposition = response.headers.get('Content-Disposition');
      const filename = extractFilenameFromContentDisposition(
        contentDisposition,
        `lista-presenca-sessao-${session.id}`
      );

      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
    },
    error: (err) => {
      console.error('Erro ao baixar lista de presença', err);
      alert('Erro ao baixar lista de presença.');
    },
  });
}
