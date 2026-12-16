import { createContext, useContext } from "react";

export type Locale = "sw" | "en";

export type Copy = {
  overview: string;
  review: string;
  people: string;
  groups: string;
  finance: string;
  financeProviders: string;
  groupApplications: string;
  katiba: string;
  database: string;
  controls: string;
  disputes: string;
  community: string;
  support: string;
  platform: string;
  website: string;
  projects: string;
  documents: string;
  audit: string;
  settings: string;
  adminPortal: string;
  operations: string;
  signOut: string;
  search: string;
  notConfigured: string;
  loading: string;
  error: string;
  retry: string;
  empty: string;
  notConnected: string;
  save: string;
  cancel: string;
  create: string;
  edit: string;
  remove: string;
  publish: string;
  unpublish: string;
};

export type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Copy;
};

export const LocaleContext = createContext<LocaleContextValue | null>(null);

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside LocaleProvider");
  return value;
}
