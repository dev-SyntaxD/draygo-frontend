export const PAGINATION_DEFAULTS = {
  MIN_LIMIT: 10 as number,
  SMALL_LIMIT: 20 as number,
  DEFAULT_LIMIT: 50 as number,
  MAX_LIMIT: 100 as number,
};

export const RECORDS_PER_PAGE_OPTIONS = [
  { value: 10, label: '10 Records Per Page' },
  { value: 20, label: '20 Records Per Page' },
  { value: 30, label: '30 Records Per Page' },
  { value: 40, label: '40 Records Per Page' },
  { value: 50, label: '50 Records Per Page' },
  { value: 100, label: '100 Records Per Page' },
] as const;

export const TABLE_CONFIG = {
  defaultLimit: PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  maxLimit: PAGINATION_DEFAULTS.MAX_LIMIT,
  recordsPerPageOptions: RECORDS_PER_PAGE_OPTIONS,
};
