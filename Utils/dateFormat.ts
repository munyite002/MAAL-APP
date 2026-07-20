export const formatDateForAPI = (date: Date): string => {
  const year = date.getFullYear();
  
  // getMonth() returns 0-11, so we add 1 and pad with 0 if needed
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  // getDate() returns day of month
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};
