export function maskPhone(phone: string | undefined | null): string {
  if (!phone) return "—";
  const tail = phone.slice(-4);
  return `${phone.slice(0, 4)}••••${tail}`;
}

export function maskNationalId(value: string | undefined | null): string {
  if (!value) return "—";
  if (value.length <= 4) return "••••";
  return `${value.slice(0, 2)}••••••${value.slice(-2)}`;
}

export function formatDate(value: string | undefined | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("sw-TZ", { dateStyle: "medium" }).format(date);
}

export function formatDateTime(value: string | undefined | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("sw-TZ", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function relativeAge(value: string | undefined | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const hours = Math.max(0, Math.round((Date.now() - date.getTime()) / 3_600_000));
  if (hours < 1) return "dakika chache";
  if (hours < 24) return `saa ${hours}`;
  return `siku ${Math.round(hours / 24)}`;
}
