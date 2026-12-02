export type CalcMethod =
  | 'آنوئیته (فرمول نوین)'
  | 'فرمول سنتی بانک مرکزی ایران';

export type RebateMethod =
  | 'آیین‌نامه بانک مرکزی ایران (تخفیف ۹۰٪ سود آتی)'
  | 'فرمول ریاضی محض قاعده ۷۸ (تخفیف کامل)';

export interface AmortizationRow {
  installmentNumber: number;
  installmentAmount: number;
  interestShare: number;
  principalShare: number;
  remainingPrincipal: number;
}

export interface Rule78Row {
  jalaliYear: number;
  installmentCount: number;
  weightSum: number;
  allocatedInterest: number;
}

/**
 * محاسبه دقیق سال شمسی بر اساس تاریخ میلادی.
 * این تابع مرز دقیق تحویل سال (نوروز) را در سال‌های کبیسه و عادی رصد می‌کند.
 */
export function gToJ(gDate: Date): number {
  const gy = gDate.getFullYear();
  const gm = gDate.getMonth() + 1;
  const gd = gDate.getDate();

  const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0) {
    gDaysInMonth[1] = 29;
  }

  let gDayNo = gd;
  for (let i = 0; i < gm - 1; i++) {
    gDayNo += gDaysInMonth[i];
  }

  let jy = gy - 621;
  if (gDayNo < 80) {
    jy -= 1;
  }
  return jy;
}

/**
 * افزودن دقیق ماه‌ها به یک تاریخ بدون خطای سرریز روزها و اعشار تجمعی
 */
export function addMonths(sourceDate: Date, months: number): Date {
  const monthIndex = sourceDate.getMonth() + months;
  const year = sourceDate.getFullYear() + Math.floor(monthIndex / 12);
  const month = (((monthIndex % 12) + 12) % 12) + 1;

  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonths = [
    31,
    isLeap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  const day = Math.min(sourceDate.getDate(), daysInMonths[month - 1]);
  return new Date(year, month - 1, day);
}

/**
 * فرمت‌دهی سه‌رقم سه‌رقم اعداد به همراه واحد پولی انتخابی
 */
export function formatCurrency(value: number, unit = 'تومان'): string {
  if (!Number.isFinite(value)) {
    return `${value} ${unit}`;
  }
  return `${Math.round(value).toLocaleString('en-US')} ${unit}`;
}

/**
 * محاسبه قسط ماهانه و سود کل بر اساس فرمول انتخابی:
 * ۱. روش آنوئیته استاندارد
 * ۲. روش سنتی بانک مرکزی ایران
 */
export function calculateInstallments(
  principal: number,
  ratePct: number,
  months: number,
  formulaType: CalcMethod = 'آنوئیته (فرمول نوین)'
): { installment: number; totalInterest: number } {
  if (months <= 0 || principal <= 0) {
    return { installment: 0, totalInterest: 0 };
  }

  if (ratePct === 0) {
    return {
      installment: principal / months,
      totalInterest: 0,
    };
  }

  if (formulaType === 'آنوئیته (فرمول نوین)') {
    const i = ratePct / 1200.0;
    const factor = Math.pow(1 + i, months);
    const installment = (principal * i * factor) / (factor - 1);
    const totalRepay = installment * months;
    const totalInterest = totalRepay - principal;
    return { installment, totalInterest };
  }

  const totalInterest = (principal * ratePct * (months + 1)) / 2400.0;
  const totalRepay = principal + totalInterest;
  const installment = totalRepay / months;
  return { installment, totalInterest };
}

/**
 * تولید جدول استهلاک گام‌به‌گام وام برای درک توزیع اصل و سود در هر قسط
 */
export function generateAmortizationSchedule(
  principal: number,
  ratePct: number,
  months: number,
  installment: number,
  formulaType: CalcMethod
): AmortizationRow[] {
  const schedule: AmortizationRow[] = [];
  let remainingBalance = principal;
  const monthlyRate = ratePct / 1200.0;

  for (let m = 1; m <= months; m++) {
    let interestPayment = 0;
    let principalPayment = 0;

    if (formulaType === 'آنوئیته (فرمول نوین)') {
      if (ratePct > 0) {
        interestPayment = remainingBalance * monthlyRate;
        principalPayment = installment - interestPayment;
      } else {
        interestPayment = 0;
        principalPayment = installment;
      }
    } else {
      const totalInterest = (principal * ratePct * (months + 1)) / 2400.0;
      interestPayment = totalInterest / months;
      principalPayment = installment - interestPayment;
    }

    remainingBalance -= principalPayment;
    if (remainingBalance < 0 || m === months) {
      remainingBalance = 0;
    }

    schedule.push({
      installmentNumber: m,
      installmentAmount: Math.round(installment),
      interestShare: Math.round(interestPayment),
      principalShare: Math.round(principalPayment),
      remainingPrincipal: Math.round(remainingBalance),
    });
  }

  return schedule;
}

/**
 * تخصیص سود کل R به تفکیک سال‌های شمسی بر اساس قاعده ۷۸
 */
export function rule78InterestDistribution(
  totalInterest: number,
  months: number,
  startDate: Date
): Rule78Row[] {
  if (months <= 0 || totalInterest <= 0) {
    return [];
  }

  const totalWeight = (months * (months + 1)) / 2;
  const yearBuckets = new Map<number, { count: number; weightSum: number }>();

  for (let i = 1; i <= months; i++) {
    const instDate = addMonths(startDate, i - 1);
    const jYear = gToJ(instDate);
    const weight = months - i + 1;

    const current = yearBuckets.get(jYear) ?? { count: 0, weightSum: 0 };
    current.count += 1;
    current.weightSum += weight;
    yearBuckets.set(jYear, current);
  }

  const sortedYears = Array.from(yearBuckets.keys()).sort((a, b) => a - b);
  return sortedYears.map((y) => {
    const bucket = yearBuckets.get(y)!;
    const allocatedInterest = totalInterest * (bucket.weightSum / totalWeight);
    return {
      jalaliYear: y,
      installmentCount: bucket.count,
      weightSum: Math.trunc(bucket.weightSum),
      allocatedInterest: Math.round(allocatedInterest),
    };
  });
}
