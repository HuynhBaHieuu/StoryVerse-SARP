import { createHash } from 'node:crypto';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/** `cloudinary://<api_key>:<api_secret>@<cloud_name>`, as shown on the Cloudinary dashboard. */
export function parseCloudinaryUrl(url: string | undefined): CloudinaryConfig | null {
  if (!url) return null;
  const u = new URL(url);
  if (u.protocol !== 'cloudinary:' || !u.username || !u.password || !u.hostname) {
    throw new Error('CLOUDINARY_URL must look like cloudinary://<key>:<secret>@<cloud_name>');
  }
  return {
    cloudName: u.hostname,
    apiKey: decodeURIComponent(u.username),
    apiSecret: decodeURIComponent(u.password),
  };
}

/** Cloudinary's request signature: SHA-1 of the params sorted as a=1&b=2, followed by the secret. */
export function sign(params: Record<string, string>, secret: string) {
  const query = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1')
    .update(query + secret)
    .digest('hex');
}

/**
 * Signed upload to a fixed public_id (re-uploading replaces it). Returns the https URL.
 * Errors carry Cloudinary's HTTP `status` (400 = the file was rejected).
 */
export async function uploadImage(
  cfg: CloudinaryConfig,
  file: Blob,
  publicId: string,
  extra: Record<string, string> = {},
): Promise<string> {
  const params: Record<string, string> = {
    public_id: publicId,
    overwrite: 'true',
    invalidate: 'true',
    timestamp: String(Math.floor(Date.now() / 1000)),
    ...extra,
  };
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append('api_key', cfg.apiKey);
  form.append('signature', sign(params, cfg.apiSecret));
  form.append('file', file);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const body = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message: string };
  };
  if (!res.ok || !body.secure_url) {
    throw Object.assign(new Error(body.error?.message ?? `Cloudinary HTTP ${res.status}`), {
      status: res.status,
    });
  }
  return body.secure_url;
}
