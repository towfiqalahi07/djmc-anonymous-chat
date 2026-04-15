export interface Student {
  roll: string;
  name: string;
  gender: 'male' | 'female';
}

export const djmcDataset: Student[] = [
  { roll: "35001", name: "Ahmed Khan", gender: "male" },
  { roll: "35002", name: "Fatima Rahman", gender: "female" },
  { roll: "35003", name: "Omar Farooq", gender: "male" },
  { roll: "35004", name: "Aisha Siddiqa", gender: "female" },
  { roll: "35005", name: "Hassan Ali", gender: "male" },
  { roll: "35006", name: "Zainab Binte", gender: "female" },
  { roll: "35007", name: "Usman Ghani", gender: "male" },
  { roll: "35008", name: "Khadija Tul", gender: "female" },
  { roll: "35009", name: "Ali Akbar", gender: "male" },
  { roll: "35010", name: "Mariam Begum", gender: "female" },
  { roll: "admin", name: "Admin User", gender: "male" }, // Example admin
];
