const quarter = 15 * 60_000;

/** Step in elapsed time, so clock changes and date boundaries agree in both places. */
export function comparisonTime(now: Date, step: number) {
  if (step === 0) return now;
  const slot = now.getTime() / quarter;
  return new Date(
    (step > 0 ? Math.floor(slot) + step : Math.ceil(slot) + step) * quarter,
  );
}

export function timeIn(timeZone: string) {
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    timeStyle: 'short',
    hourCycle: 'h23',
  });
  const calendar = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
  });
  return (date: Date) => ({
    date: calendar.format(date),
    time: clock.format(date),
  });
}
