// Device fingerprint utility for unique device identification in Intellect IQ

const DEVICE_ID_KEY = 'intellect_iq_device_id';

export function getOrCreateDeviceId(): string {
  try {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
      const timePart = Date.now().toString(36).substring(3, 7).toUpperCase();
      deviceId = `DEV-${randomPart}-${timePart}`;
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  } catch (e) {
    // Fallback if localStorage is restricted
    return `DEV-TMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  }
}

export function getDeviceSummary(): string {
  const ua = navigator.userAgent;
  let browser = 'Browser';
  if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Safari')) browser = 'Safari';

  let os = 'Unknown OS';
  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  const screenRes = typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : '';
  return `${browser} on ${os} (${screenRes})`;
}
