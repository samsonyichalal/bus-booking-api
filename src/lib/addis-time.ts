export const ADDIS_UTC_OFFSET = "+03:00";

export const parseAddisLocal = (local: string): Date => {
  return new Date(`${local}${ADDIS_UTC_OFFSET}`);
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

