export function extractDateString(date: Date, type: 'local' | 'utc') {
  const yearNumber =
    type === 'local' ? date.getFullYear() : date.getUTCFullYear();
  const monthNumber =
    type === 'local' ? date.getMonth() + 1 : date.getUTCMonth() + 1;
  const dateNumber = type === 'local' ? date.getDate() : date.getUTCDate();

  const yearString = String(yearNumber).padStart(4, '0');
  const monthString = String(monthNumber).padStart(2, '0');
  const dayString = String(dateNumber).padStart(2, '0');
  return `${yearString}-${monthString}-${dayString}`;
}
