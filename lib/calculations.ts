export type Inputs = {
  profile: {
    name: string;
    age: number;
    retirementAge: number;
    lifeExpectancy: number;
  };
  retirement: {
    inflation: number;
    investmentReturn: number;
    socialSecurityMonthly: number;
    currentRetirementBalance: number;
    annualSaving: number;
  };
  housing: {
    grossMonthlyPay: number;
    federalTax: number;
    stateTax: number;
    socialSecurityTax: number;
    medicareTax: number;
    homePrice: number;
    downPaymentPct: number;
    mortgageRate: number;
    mortgageTermYears: number;
    hoaMonthly: number;
    maintenanceRateAnnualBuyNow: number;
    maintenanceRateAnnualRetirement: number;
    currentRentMonthly: number;
    waitYears: number;
  };
  living: {
    totalMonthlyExpenses: number;
  };
  expenses: Record<string, number>;
};

export function pmt(rate: number, nper: number, pv: number, fvValue = 0, type = 0) {
  if (!rate) return -(fvValue + pv) / nper;
  return -(
    rate * (fvValue + Math.pow(1 + rate, nper) * pv)
  ) / ((1 + rate * type) * (Math.pow(1 + rate, nper) - 1));
}

export function pv(rate: number, nper: number, pmtValue: number, fvValue = 0, type = 0) {
  if (!rate) return -(fvValue + pmtValue * nper);
  return -(
    (fvValue + (pmtValue * (1 + rate * type) * (Math.pow(1 + rate, nper) - 1)) / rate) /
    Math.pow(1 + rate, nper)
  );
}

export function fv(rate: number, nper: number, pmtValue: number, pvValue = 0, type = 0) {
  if (!rate) return -(pvValue + pmtValue * nper);
  return -(
    pvValue * Math.pow(1 + rate, nper) +
    (pmtValue * (1 + rate * type) * (Math.pow(1 + rate, nper) - 1)) / rate
  );
}

export function calculate(inputs: Inputs) {
  const p = inputs.profile;
  const r = inputs.retirement;
  const h = inputs.housing;
  const l = inputs.living;

  const expenseBreakdown = Object.entries(inputs.expenses)
    .map(([label, value]) => ({ label, value }))
    .filter((x) => Number.isFinite(x.value) && x.value > 0);

  const totalExpense = expenseBreakdown.reduce((sum, x) => sum + x.value, 0);

  const netMonthlyIncome =
    h.grossMonthlyPay -
    h.federalTax -
    h.stateTax -
    h.socialSecurityTax -
    h.medicareTax;

  const loanAmountNow = h.homePrice * (1 - h.downPaymentPct);
  const mortgageMonthlyNow = -pmt(h.mortgageRate / 12, h.mortgageTermYears * 12, loanAmountNow);
  const maintenanceMonthlyNow = (h.homePrice * h.maintenanceRateAnnualBuyNow) / 12;
  const maintenanceMonthlyRetirement = (h.homePrice * h.maintenanceRateAnnualRetirement) / 12;

  const annualConsumption =
    (l.totalMonthlyExpenses - h.currentRentMonthly) * 12 + maintenanceMonthlyRetirement * 12;

  const yearsToRetirement = p.retirementAge - p.age;
  const yearsInRetirement = p.lifeExpectancy - p.retirementAge;
  const realReturn = (1 + r.investmentReturn) / (1 + r.inflation) - 1;

  const projectedAnnualConsumptionAtRetirement =
    annualConsumption * Math.pow(1 + r.inflation, yearsToRetirement);

  const retirementNeedBeforeSS = -pv(
    realReturn,
    yearsInRetirement,
    projectedAnnualConsumptionAtRetirement,
    0,
    0
  );

  const socialSecurityAnnualAtRetirement =
    r.socialSecurityMonthly * 12 * Math.pow(1 + r.inflation, yearsToRetirement);

  const retirementNeedAfterSS =
    retirementNeedBeforeSS - -pv(realReturn, yearsInRetirement, socialSecurityAnnualAtRetirement, 0, 0);

  const totalProjectedAssetsAtRetirement = fv(
    r.investmentReturn,
    yearsToRetirement,
    -r.annualSaving,
    -r.currentRetirementBalance,
    0
  );

  const retirementFundingGap = retirementNeedAfterSS - totalProjectedAssetsAtRetirement;

  const requiredAnnualSavingToCloseGap =
    yearsToRetirement > 0
      ? Math.max(
          0,
          -pmt(r.investmentReturn, yearsToRetirement, r.currentRetirementBalance, retirementNeedAfterSS)
        )
      : 0;

  const requiredMonthlySavingToCloseGap = requiredAnnualSavingToCloseGap / 12;

  const buyNowMonthlySurplus =
    netMonthlyIncome -
    l.totalMonthlyExpenses -
    mortgageMonthlyNow -
    h.hoaMonthly -
    maintenanceMonthlyNow +
    h.currentRentMonthly;

  const originalDownPayment = h.homePrice * h.downPaymentPct;
  const totalHousingBuyNow = mortgageMonthlyNow + h.hoaMonthly + maintenanceMonthlyNow;
  const monthlySavingsWhileRenting = totalHousingBuyNow - h.currentRentMonthly;
  const totalSavedWait = monthlySavingsWhileRenting * 12 * h.waitYears;
  const newDownPayment = originalDownPayment + Math.max(0, totalSavedWait);
  const newLoanAmount = Math.max(h.homePrice - newDownPayment, 0);
  const newMortgageMonthly = -pmt(h.mortgageRate / 12, h.mortgageTermYears * 12, newLoanAmount);
  const nonRentExpenses = l.totalMonthlyExpenses - h.currentRentMonthly + 79;
  const waitMonthlySurplus =
    netMonthlyIncome - nonRentExpenses - newMortgageMonthly - h.hoaMonthly - maintenanceMonthlyNow;

  const fundedRatio = retirementNeedAfterSS > 0
    ? Math.max(0, Math.min(1, totalProjectedAssetsAtRetirement / retirementNeedAfterSS))
    : 1;

  const buyNowScore = buyNowMonthlySurplus - Math.max(0, retirementFundingGap / 240);
  const waitScore = waitMonthlySurplus - Math.max(0, retirementFundingGap / 280);

  let recommendation = "Your plan looks balanced.";
  if (buyNowScore < 0 && waitScore > buyNowScore) {
    recommendation = `Waiting about ${h.waitYears} years looks safer because it improves cash flow and gives you more room to strengthen retirement savings.`;
  } else if (retirementFundingGap > 0 && requiredMonthlySavingToCloseGap > 0) {
    recommendation = "Buying may still work, but retirement is underfunded. Prioritize increasing monthly saving before committing to a bigger housing payment.";
  } else if (buyNowMonthlySurplus > 0) {
    recommendation = "Your current inputs suggest buying now is affordable while staying relatively on track.";
  }

  return {
    totalExpense,
    expenseBreakdown,
    netMonthlyIncome,
    mortgageMonthlyNow,
    maintenanceMonthlyNow,
    annualConsumption,
    yearsToRetirement,
    yearsInRetirement,
    realReturn,
    projectedAnnualConsumptionAtRetirement,
    retirementNeedAfterSS,
    totalProjectedAssetsAtRetirement,
    retirementFundingGap,
    requiredMonthlySavingToCloseGap,
    buyNowMonthlySurplus,
    waitMonthlySurplus,
    newDownPayment,
    newMortgageMonthly,
    fundedRatio,
    recommendation
  };
}
