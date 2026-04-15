// Basic word filter for extreme abuse
const BAD_WORDS = [
  "abuse1", "abuse2", "slur1", "slur2" // Placeholder for actual words
];

export const filterMessage = (text: string): string => {
  let filtered = text;
  BAD_WORDS.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    filtered = filtered.replace(regex, '***');
  });
  return filtered;
};
