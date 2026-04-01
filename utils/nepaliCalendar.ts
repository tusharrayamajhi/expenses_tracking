interface BsDate {
  bsYear: number;
  bsMonth: number; // 1-12
  bsDay: number;
}

const bsMonthNames = [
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

// Simplified mapping for current date to BS.
// For a real app, use a proper AD-BS converter library (e.g., 'nepali-calendar').
// This example uses fixed values for demonstration or assumes your system locale might handle it
// or you'll manually manage the BS date.
// For demonstration, let's hardcode a current BS year/month or use a simple approximation.

const getApproximateCurrentBsDate = (): BsDate => {
  const currentAdYear = new Date().getFullYear();
  // Nepali calendar typically starts around mid-April (Baisakh 1)
  // A rough approximation: BS year is approx AD year + 56/57 years
  const bsYear = currentAdYear + 56; // This is a rough estimate.
  const bsMonth = new Date().getMonth() + 1; // AD month, 1-12. This is NOT accurate for BS.
  // A real library would convert AD date to BS date.
  const bsDay = new Date().getDate();

  // For simplicity, let's just pick a consistent BS year and month
  // Or if you want a dynamic but still simple one:
  // let's say 2080 BS for now, and actual month
  const actualBsYear = 2080; // Example
  const actualBsMonth = (new Date().getMonth() % 12) + 1; // This is not accurate, but for dropdown demo.

  return {bsYear: actualBsYear, bsMonth: actualBsMonth, bsDay: 1};
};

export const getBsMonthName = (monthNumber: number): string => {
  if (monthNumber < 1 || monthNumber > 12) {
    return "Invalid Month";
  }
  return bsMonthNames[monthNumber - 1];
};

export const getCurrentBsMonthAndYear = (): {
  bsYear: number;
  bsMonth: number;
} => {
  const {bsYear, bsMonth} = getApproximateCurrentBsDate();
  return {bsYear, bsMonth};
};

export const getBsYears = (range: number = 5): number[] => {
  const currentBsYear = getCurrentBsMonthAndYear().bsYear;
  const years = [];
  for (let i = -range; i <= range; i++) {
    years.push(currentBsYear + i);
  }
  return years.sort((a, b) => b - a); // Most recent first
};

export const bsMonths = [
  {label: "Baisakh", value: 1},
  {label: "Jestha", value: 2},
  {label: "Ashadh", value: 3},
  {label: "Shrawan", value: 4},
  {label: "Bhadra", value: 5},
  {label: "Ashwin", value: 6},
  {label: "Kartik", value: 7},
  {label: "Mangsir", value: 8},
  {label: "Poush", value: 9},
  {label: "Magh", value: 10},
  {label: "Falgun", value: 11},
  {label: "Chaitra", value: 12},
];
