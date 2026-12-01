const FAST_ZONE_PREFIXES = ['36', '38', '39', '40', '11', '56'];
const DEFAULT_DELIVERY_WINDOW = '10:00 AM – 8:00 PM';

const isFastDeliveryPincode = (pincode) => {
  const clean = String(pincode || '').trim();
  return /^\d{6}$/.test(clean) && FAST_ZONE_PREFIXES.some((p) => clean.startsWith(p));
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

const formatDeliveryDate = (date, includeYear = true) => {
  const options = {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  };
  return new Date(date).toLocaleDateString('en-IN', options);
};

const calculateEstimatedDelivery = (pincode, now = new Date()) => {
  const fast = isFastDeliveryPincode(pincode);
  const minDays = fast ? 2 : 4;
  const maxDays = fast ? 3 : 5;

  // Determine IST clock to honor the 6:00 PM IST same-day dispatch cutoff
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const istNow = new Date(utcMs + 330 * 60000);
  const pastCutoff = istNow.getHours() >= 18;

  const dispatchStart = pastCutoff ? addBusinessDays(now, 1) : new Date(now);
  const earliestDate = addBusinessDays(dispatchStart, minDays);
  const targetDate = addBusinessDays(dispatchStart, maxDays);

  return {
    isFastZone: fast,
    minDays,
    maxDays,
    estimatedDeliveryDate: formatDeliveryDate(targetDate, true),
    estimatedRange: `${formatDeliveryDate(earliestDate, false)} – ${formatDeliveryDate(targetDate, false)}`,
    deliveryWindow: DEFAULT_DELIVERY_WINDOW,
  };
};

module.exports = {
  FAST_ZONE_PREFIXES,
  DEFAULT_DELIVERY_WINDOW,
  isFastDeliveryPincode,
  calculateEstimatedDelivery,
};
