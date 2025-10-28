// lib/utils.js
export function formatDate(dateString) {
  // format date nicely
  // example: from this 👉 2025-05-20 to this 👉 May 20, 2025
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function MaterialscreenformatDate(dateString) {
  const date = new Date(dateString);

  // Month names in uppercase for 'MMM' format
  const monthNames = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
  ];

  // Use UTC methods to ensure the date is not shifted
  const day = date.getUTCDate();
  const monthIndex = date.getUTCMonth();
  const year = date.getUTCFullYear();

  // Format the day to ensure two digits (e.g., '05' instead of '5')
  const formattedDay = day < 10 ? `0${day}` : `${day}`;

  // Combine to 'DD MMM YYYY'
  return `${formattedDay} ${monthNames[monthIndex]} ${year}`;
}