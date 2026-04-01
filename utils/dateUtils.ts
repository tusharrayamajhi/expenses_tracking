// src/utils/dateUtils.ts
import NepaliDate from "nepali-date-converter";

// Converts a Gregorian Date object to a NepaliDate object
export const toNepaliDate = (gregorianDate: Date): NepaliDate => {
  return new NepaliDate(gregorianDate);
};

// Formats a NepaliDate object into a readable BS date string
export const formatBsDate = (nepaliDate: NepaliDate): string => {
  // Example format: "२०८० चैत २९" (2080 Chaitra 29)
  // Or "Chaitra 29, 2080"
  return `${nepaliDate.getMonth()} ${nepaliDate.getDate()}, ${nepaliDate.getYear()}`;
};

// Helper to get Nepali month name (1-indexed for your schema)
export const getNepaliMonthName = (monthNumber: number): string => {
  const nepaliMonths = [
    "Baisakh",
    "Jestha",
    "Ashadh",
    "Shrawan",
    "Bhadra",
    "Ashwin",
    "Kartik",
    "Mangsir",
    "Poush",
    "Magh",
    "Falgun",
    "Chaitra",
  ];
  return nepaliMonths[monthNumber - 1] || "Invalid Month";
};

// You might add more utilities later, e.g., to convert BS to AD if you need a BS date picker.
