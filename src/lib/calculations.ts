export interface ChargeLine {
  label: string;
  amount: number;
}

export interface ChargeCalculationInput {
  tariffName: string;
  tariffAmount: number;
  discountType?: { name: string; kind: string; value: number } | null;
  customDiscount?: number;
  excusedDatesSorted: string[]; // YYYY-MM-DD sorted ascending
  workingDaysPerMonth: number;
  excusedMode: string; // DAILY_RATE | FIXED_PERCENT
  excusedPercentPerDay: number;
  minConsecutiveExcused: number;
  maxMonthlyReductionPct: number;
  activeClubs: { name: string; monthlyPrice: number }[];
}

export function countQualifyingExcusedDays(
  datesSorted: string[],
  minConsecutive: number
): number {
  if (datesSorted.length === 0) return 0;
  if (minConsecutive <= 1) return datesSorted.length;

  // Group into consecutive streaks (allowing Sunday skips)
  const streaks: string[][] = [];
  let current: string[] = [datesSorted[0]];

  for (let i = 1; i < datesSorted.length; i++) {
    const prev = new Date(datesSorted[i - 1]);
    const curr = new Date(datesSorted[i]);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    // 1 day apart, or 2 days apart across Sunday
    if (diffDays <= 2) {
      current.push(datesSorted[i]);
    } else {
      streaks.push(current);
      current = [datesSorted[i]];
    }
  }
  streaks.push(current);

  return streaks
    .filter((s) => s.length >= minConsecutive)
    .reduce((sum, s) => sum + s.length, 0);
}

export function calculateChildMonthlyCharge(input: ChargeCalculationInput) {
  const lines: ChargeLine[] = [
    {
      label: `Asosiy tarif (${input.tariffName})`,
      amount: input.tariffAmount,
    },
  ];

  // 1. Discounts
  let discountAmount = 0;
  if (input.discountType) {
    if (input.discountType.kind === "PERCENT") {
      const d = Math.round((input.tariffAmount * input.discountType.value) / 100);
      discountAmount += d;
      lines.push({
        label: `${input.discountType.name} (${input.discountType.value}%)`,
        amount: -d,
      });
    } else {
      const d = Math.round(input.discountType.value);
      discountAmount += d;
      lines.push({
        label: input.discountType.name,
        amount: -d,
      });
    }
  }

  if (input.customDiscount && input.customDiscount > 0) {
    discountAmount += input.customDiscount;
    lines.push({
      label: "Maxsus individual chegirma",
      amount: -input.customDiscount,
    });
  }

  const netTariffAfterDiscount = Math.max(0, input.tariffAmount - discountAmount);

  // 2. Excused-days reduction
  const qualifyingDays = countQualifyingExcusedDays(
    input.excusedDatesSorted,
    input.minConsecutiveExcused
  );

  let rawReduction = 0;
  if (qualifyingDays > 0) {
    if (input.excusedMode === "FIXED_PERCENT") {
      rawReduction = Math.round(
        (netTariffAfterDiscount * (input.excusedPercentPerDay * qualifyingDays)) /
          100
      );
    } else {
      const dailyRate =
        netTariffAfterDiscount / Math.max(1, input.workingDaysPerMonth);
      rawReduction = Math.round(dailyRate * qualifyingDays);
    }
  }

  const maxAllowedReduction = Math.round(
    (netTariffAfterDiscount * input.maxMonthlyReductionPct) / 100
  );
  const excusedReduction = Math.min(rawReduction, maxAllowedReduction);

  if (excusedReduction > 0) {
    lines.push({
      label: `Sababli ${qualifyingDays} kun qayta hisoblandi`,
      amount: -excusedReduction,
    });
  }

  // 3. Club fees
  let clubFeesAmount = 0;
  for (const club of input.activeClubs) {
    clubFeesAmount += club.monthlyPrice;
    lines.push({
      label: `To'garak: ${club.name}`,
      amount: club.monthlyPrice,
    });
  }

  const totalAmount = Math.max(
    0,
    input.tariffAmount - discountAmount - excusedReduction + clubFeesAmount
  );

  return {
    tariffAmount: input.tariffAmount,
    discountAmount,
    excusedDaysCount: qualifyingDays,
    excusedReduction,
    clubFeesAmount,
    totalAmount,
    lines,
  };
}

export function calculatePayrollRow(params: {
  payType: string;
  baseRate: number;
  workingDaysInMonth: number;
  daysWorked: number;
  hoursWorked: number;
  bonus: number;
  penalty: number;
  advance: number;
  incomeTaxRate: number;
  socialTaxRate: number;
}) {
  let baseCalculated = 0;
  if (params.payType === "DAILY") {
    baseCalculated = Math.round(params.baseRate * params.daysWorked);
  } else if (params.payType === "HOURLY") {
    baseCalculated = Math.round(params.baseRate * params.hoursWorked);
  } else {
    // MONTHLY prorated by days worked
    baseCalculated = Math.round(
      (params.baseRate * params.daysWorked) /
        Math.max(1, params.workingDaysInMonth)
    );
  }

  const gross = Math.max(0, baseCalculated + params.bonus - params.penalty);
  const incomeTax = Math.round((gross * params.incomeTaxRate) / 100);
  const netToHand = Math.max(0, gross - incomeTax - params.advance);
  const socialTax = Math.round((gross * params.socialTaxRate) / 100);

  return {
    baseCalculated,
    gross,
    incomeTax,
    netToHand,
    socialTax,
  };
}

export function calculateEstimatedTax(params: {
  taxRegime: string;
  turnoverTaxRate: number;
  vatRate: number;
  profitTaxRate: number;
  totalIncome: number;
  totalExpense: number;
}) {
  if (params.taxRegime === "VAT_PROFIT") {
    const vatEstimate = Math.round(
      (params.totalIncome * params.vatRate) / (100 + params.vatRate)
    );
    const taxableProfit = Math.max(
      0,
      params.totalIncome - vatEstimate - params.totalExpense
    );
    const profitTax = Math.round((taxableProfit * params.profitTaxRate) / 100);
    return {
      regimeLabel: `QQS (${params.vatRate}%) + Foyda solig'i (${params.profitTaxRate}%)`,
      primaryTax: vatEstimate,
      secondaryTax: profitTax,
      totalEstimatedTax: vatEstimate + profitTax,
      breakdown: [
        { label: `QQS (${params.vatRate}% hisoblangan)`, amount: vatEstimate },
        {
          label: `Foyda solig'i (${params.profitTaxRate}%)`,
          amount: profitTax,
        },
      ],
    };
  }

  const turnoverTax = Math.round(
    (params.totalIncome * params.turnoverTaxRate) / 100
  );
  return {
    regimeLabel: `Aylanmadan olinadigan soliq (${params.turnoverTaxRate}%)`,
    primaryTax: turnoverTax,
    secondaryTax: 0,
    totalEstimatedTax: turnoverTax,
    breakdown: [
      {
        label: `Jami tushumdan ${params.turnoverTaxRate}% aylanma solig'i`,
        amount: turnoverTax,
      },
    ],
  };
}
