export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "-";
  
  // Use UTC to avoid timezone issues
  const date = new Date(dateString);
  
  if (isNaN(date.getTime())) return "-";
  
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = String(date.getUTCFullYear()).slice(-2);
  
  return `${day}.${month}.${year}`;
}

export function formatDateFull(dateString: string | null | undefined): string {
  if (!dateString) return "-";
  
  const date = new Date(dateString);
  
  if (isNaN(date.getTime())) return "-";
  
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = String(date.getUTCFullYear());
  
  return `${day}.${month}.${year}`;
}
