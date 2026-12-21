export const ADDIS_UTC_OFFSET = "+03:00";

export const parseAddisLocal = (local: string): Date => {
  const normalized =
    local.length === 16 ? `${local}:00` : local;

  return new Date(`${normalized}${ADDIS_UTC_OFFSET}`);
};

export const addisDayRange = (
  day: string
): { start: Date; end: Date } => {
  const start = new Date(`${day}T00:00:00${ADDIS_UTC_OFFSET}`);

  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000),
  };
};

