import levenshtein from 'js-levenshtein';
import { djmcDataset, Student } from '@/data/mockStudents';

export const verifyUser = (roll: string, name: string): Student | null => {
  const student = djmcDataset.find((s) => s.roll === roll);

  if (!student) return null;

  const storedName = student.name.toLowerCase().trim();
  const inputName = name.toLowerCase().trim();

  // If exact match, return immediately
  if (storedName === inputName) return student;

  const distance = levenshtein(storedName, inputName);
  const maxLength = Math.max(storedName.length, inputName.length);

  // Calculate similarity percentage
  const similarity = ((maxLength - distance) / maxLength) * 100;

  // Around 50% match allowed as per requirements
  if (similarity >= 50) {
    return student;
  }

  return null;
};
