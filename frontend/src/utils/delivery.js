export const PINCODE_STORAGE_KEY = 'atelier_delivery_pincode';
export const DEFAULT_DELIVERY_WINDOW = '10:00 AM – 8:00 PM';

const FAST_ZONE_PREFIXES = ['36', '38', '39', '40', '11', '56'];

export const isValidIndianPincode = (pincode) =>
  /^\d{6}$/.test(String(pincode || '').trim());

export const isFastDeliveryPincode = (pincode) => {
  const clean = String(pincode || '').trim();
  return isValidIndianPincode(clean) && FAST_ZONE_PREFIXES.some((p) => clean.startsWith(p));
};

const addBusinessDays = (startDate, daysToAdd) => {
  const date = new Date(startDate);
  let added = 0;
  while (added < daysToAdd) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) {
      added += 1;
    }
  }
  return date;
};

const formatDateShort = (date, includeYear = false) =>
  new Date(date).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  });

export const getISTCutoffStatus = (now = new Date()) => {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const istNow = new Date(utcMs + 330 * 60000);
  const hour = istNow.getHours();
  const minute = istNow.getMinutes();
  const isBeforeCutoff = hour < 18;
  const minsRemaining = isBeforeCutoff ? (18 - hour) * 60 - minute : 0;
  const hrsLeft = Math.floor(minsRemaining / 60);
  const minsLeft = minsRemaining % 60;

  return {
    isBeforeCutoff,
    istNow,
    countdownText:
      isBeforeCutoff && hrsLeft > 0
        ? `${hrsLeft}h ${minsLeft}m left for today’s dispatch`
        : isBeforeCutoff
        ? `${minsLeft}m left for today’s dispatch`
        : 'Orders placed now ship first thing next business morning',
  };
};

export const calculateDeliveryEstimate = (pincode, now = new Date()) => {
  const clean = String(pincode || '').trim();
  if (!isValidIndianPincode(clean)) {
    return null;
  }

  const fast = isFastDeliveryPincode(clean);
  const minDays = fast ? 2 : 4;
  const maxDays = fast ? 3 : 5;
  const cutoff = getISTCutoffStatus(now);

  const dispatchStart = cutoff.isBeforeCutoff
    ? new Date(now)
    : addBusinessDays(now, 1);

  const startDate = addBusinessDays(dispatchStart, minDays);
  const endDate = addBusinessDays(dispatchStart, maxDays);

  return {
    isValid: true,
    pincode: clean,
    isFastZone: fast,
    minDays,
    maxDays,
    startDate,
    endDate,
    dateRangeLabel: `${formatDateShort(startDate, false)} – ${formatDateShort(endDate, false)}`,
    expectedDateLabel: formatDateShort(endDate, true),
    windowLabel: DEFAULT_DELIVERY_WINDOW,
    speedLabel: fast ? 'Priority Regional Dispatch (2–3 Business Days)' : 'Standard Atelier Courier (4–5 Business Days)',
    cutoff,
  };
};
