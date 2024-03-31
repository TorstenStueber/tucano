export function getTimeDifferenceString(
  timePointInFuture: number | undefined,
): string | undefined {
  if (timePointInFuture === undefined) return undefined;

  let difference = Math.max(0, timePointInFuture - Date.now());

  if (difference === 0) return undefined;
  difference = Math.floor(difference / 1000);

  if (difference < 60) {
    return `${difference} second${difference === 1 ? '' : 's'}`;
  }
  difference = Math.floor(difference / 60);

  if (difference < 60) {
    return `${difference} minute${difference === 1 ? '' : 's'}`;
  }
  difference = Math.floor(difference / 60);

  if (difference < 24) {
    return `${difference} hour${difference === 1 ? '' : 's'}`;
  }
  difference = Math.floor(difference / 24);

  return `${difference} day${difference === 1 ? '' : 's'}`;
}
