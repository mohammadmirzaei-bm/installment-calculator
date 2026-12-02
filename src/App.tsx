import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MetricCard } from './components/MetricCard';
import { Sidebar } from './components/Sidebar';
import {
  CalcMethod,
  RebateMethod,
  calculateInstallments,
  formatCurrency,
  generateAmortizationSchedule,
  rule78InterestDistribution,
} from './utils/calculations';

type TabKey = 'summary' | 'rule78' | 'early' | 'penalty';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function App() {
  const currencyUnit = 'تومان';

  // سایدبار
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [calcMethod, setCalcMethod] = useState<CalcMethod>(
    'آنوئیته (فرمول نوین)'
  );
  const [rawPrice, setRawPrice] = useState<number>(10000000);
  const [downPct, setDownPct] = useState<number>(20);
  const [monthsInput, setMonthsInput] = useState<number>(12);
  const [annualRateInput, setAnnualRateInput] = useState<number>(23.0);

  // تب فعال
  const [activeTab, setActiveTab] = useState<TabKey>('summary');

  // ورودی‌های تب ۲ (قاعده ۷۸)
  const [contractStartStr, setContractStartStr] = useState<string>(
    getTodayDateString
  );

  // ورودی‌های تب ۳ (تسویه زودهنگام)
  const [paidInstallmentsRaw, setPaidInstallmentsRaw] = useState<number>(0);
  const [rebateMethod, setRebateMethod] = useState<RebateMethod>(
    'آیین‌نامه بانک مرکزی ایران (تخفیف ۹۰٪ سود آتی)'
  );

  // ورودی‌های تب ۴ (جریمه دیرکرد)
  const [customPenaltyRate, setCustomPenaltyRate] = useState<number>(6.0);
  const [delayDays, setDelayDays] = useState<number>(30);
  const [customOverdueAmt, setCustomOverdueAmt] = useState<number | null>(null);

  // محاسبات میانی
  const downPaymentVal = (rawPrice * downPct) / 100.0;
  const loanPrincipal = Math.max(rawPrice - downPaymentVal, 0);

  const { installment: monthlyPayment, totalInterest: totalInterestVal } =
    useMemo(
      () =>
        calculateInstallments(
          loanPrincipal,
          annualRateInput,
          Math.trunc(monthsInput),
          calcMethod
        ),
      [loanPrincipal, annualRateInput, monthsInput, calcMethod]
    );

  const totalRepaymentVal = loanPrincipal + totalInterestVal;

  // جدول استهلاک (تب ۱)
  const amortizationSchedule = useMemo(() => {
    if (loanPrincipal <= 0 || monthsInput <= 0) return [];
    return generateAmortizationSchedule(
      loanPrincipal,
      annualRateInput,
      Math.trunc(monthsInput),
      monthlyPayment,
      calcMethod
    );
  }, [loanPrincipal, annualRateInput, monthsInput, monthlyPayment, calcMethod]);

  // توزیع قاعده ۷۸ (تب ۲)
  const contractStartDate = useMemo(() => {
    const parts = contractStartStr.split('-').map(Number);
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date();
  }, [contractStartStr]);

  const rule78Rows = useMemo(() => {
    if (loanPrincipal <= 0 || totalInterestVal <= 0) return [];
    return rule78InterestDistribution(
      totalInterestVal,
      Math.trunc(monthsInput),
      contractStartDate
    );
  }, [loanPrincipal, totalInterestVal, monthsInput, contractStartDate]);

  // تسویه زودهنگام (تب ۳)
  const maxPaid = Math.max(0, Math.trunc(monthsInput) - 1);
  const paidInstallments = Math.min(Math.max(0, paidInstallmentsRaw), maxPaid);
  const totalTerm = Math.trunc(monthsInput);
  const remainingTerm = totalTerm - paidInstallments;
  const futureInterest =
    totalTerm > 0
      ? (totalInterestVal * (remainingTerm * (remainingTerm + 1))) /
        (totalTerm * (totalTerm + 1))
      : 0;
  const rebateVal =
    rebateMethod === 'آیین‌نامه بانک مرکزی ایران (تخفیف ۹۰٪ سود آتی)'
      ? futureInterest * 0.9
      : futureInterest;
  const payoffAmountVal = monthlyPayment * remainingTerm - rebateVal;

  // وجه التزام (تب ۴)
  const effectiveOverdueAmt =
    customOverdueAmt !== null ? customOverdueAmt : Number(monthlyPayment.toFixed(2));
  const effectiveRate = annualRateInput + customPenaltyRate;
  const calculatedPenalty =
    (effectiveOverdueAmt * effectiveRate * delayDays) / 36500.0;

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'summary', label: '📊 خلاصه تسهیلات و جدول استهلاک' },
    { key: 'rule78', label: '📅 تخصیص سود سالانه (قاعده ۷۸)' },
    { key: 'early', label: '💸 تسویه زودهنگام (تخفیف متمم)' },
    { key: 'penalty', label: '⚠️ محاسبه جریمه دیرکرد (وجه التزام)' },
  ];

  return (
    <div className="flex min-h-screen w-full" dir="rtl">
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((prev) => !prev)}
        currencyUnit={currencyUnit}
        calcMethod={calcMethod}
        onCalcMethodChange={setCalcMethod}
        rawPrice={rawPrice}
        onRawPriceChange={setRawPrice}
        downPct={downPct}
        onDownPctChange={setDownPct}
        monthsInput={monthsInput}
        onMonthsInputChange={setMonthsInput}
        annualRateInput={annualRateInput}
        onAnnualRateInputChange={setAnnualRateInput}
      />

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 md:px-12 lg:px-14">
        <div className="mx-auto max-w-6xl">
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="mb-4 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--secondary-bg-color)',
                borderColor: 'var(--border-color)',
              }}
            >
              <span>🛠️</span>
              <span>باز کردن تنظیمات قرارداد</span>
            </button>
          )}

          {sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="mb-4 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium md:hidden cursor-pointer"
              style={{
                backgroundColor: 'var(--secondary-bg-color)',
                borderColor: 'var(--border-color)',
              }}
            >
              <span>🛠️</span>
              <span>تنظیمات پایه قرارداد</span>
            </button>
          )}

          <header className="mb-6">
            <h1 className="mb-3 text-2xl font-bold sm:text-3xl">
              🎯 سامانه شبیه‌ساز و محاسباتی فروش اقساطی
            </h1>
            <p className="text-sm sm:text-base opacity-85">
              این ابزار بر اساس استانداردهای آکادمیک و قوانین جاری بانکداری
              اسلامی ایران طراحی شده است.
            </p>
          </header>

          {/* نوار تب‌ها */}
          <div
            className="mb-6 flex flex-wrap gap-1 border-b"
            style={{ borderColor: 'var(--border-color)' }}
            role="tablist"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'border-rose-500 text-rose-500'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* تب ۱: خلاصه تسهیلات و جدول استهلاک */}
          {activeTab === 'summary' && (
            <section className="space-y-6">
              <h2 className="text-xl font-bold">
                📋 جزئیات مالی محاسبات تسهیلات
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <MetricCard
                  label="مبلغ پیش‌پرداخت"
                  value={formatCurrency(downPaymentVal, currencyUnit)}
                />
                <MetricCard
                  label="اصل تسهیلات (مبلغ وام)"
                  value={formatCurrency(loanPrincipal, currencyUnit)}
                />
                <MetricCard
                  label="مبلغ هر قسط ماهانه"
                  value={formatCurrency(monthlyPayment, currencyUnit)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <MetricCard
                  label="کل سود تسهیلات"
                  value={formatCurrency(totalInterestVal, currencyUnit)}
                />
                <MetricCard
                  label="مجموع کل بازپرداخت"
                  value={formatCurrency(totalRepaymentVal, currencyUnit)}
                />
              </div>

              <hr style={{ borderColor: 'var(--border-color)' }} />

              <h2 className="text-xl font-bold">📈 جدول و نمودار استهلاک قسط</h2>

              {loanPrincipal > 0 && monthsInput > 0 ? (
                <div className="space-y-6">
                  <div>
                    <p className="mb-3 font-medium">
                      💡 <strong>نمودار سهم اصل و سود در پرداختی‌های ماهانه:</strong>
                    </p>
                    <div
                      className="h-80 w-full rounded-xl border p-4"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--metric-bg)',
                      }}
                      dir="ltr"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={amortizationSchedule}
                          margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(128,128,128,0.2)"
                          />
                          <XAxis dataKey="installmentNumber" />
                          <YAxis
                            tickFormatter={(val: number) =>
                              val.toLocaleString('en-US')
                            }
                            width={85}
                          />
                          <Tooltip
                            formatter={(value: number, name: string) => [
                              formatCurrency(value, currencyUnit),
                              name,
                            ]}
                            labelFormatter={(label) => `شماره قسط: ${label}`}
                            contentStyle={{
                              direction: 'rtl',
                              textAlign: 'right',
                              borderRadius: '10px',
                            }}
                          />
                          <Legend />
                          <Area
                            type="monotone"
                            dataKey="principalShare"
                            name="سهم اصل قسط"
                            stroke="#10b981"
                            fill="#10b981"
                            fillOpacity={0.35}
                          />
                          <Area
                            type="monotone"
                            dataKey="interestShare"
                            name="سهم سود قسط"
                            stroke="#3b82f6"
                            fill="#3b82f6"
                            fillOpacity={0.35}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 font-medium">
                      💡 <strong>جدول پرداخت جزئیات اقساط:</strong>
                    </p>
                    <div
                      className="max-h-[420px] overflow-auto rounded-xl border"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <table className="w-full border-collapse text-right text-sm">
                        <thead
                          className="sticky top-0"
                          style={{
                            backgroundColor: 'var(--secondary-bg-color)',
                          }}
                        >
                          <tr>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              شماره قسط
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              مبلغ قسط
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              سهم سود قسط
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              سهم اصل قسط
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              باقیمانده اصل
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {amortizationSchedule.map((row) => (
                            <tr
                              key={row.installmentNumber}
                              className="border-b last:border-b-0 hover:bg-black/5 dark:hover:bg-white/5"
                              style={{ borderColor: 'var(--border-color)' }}
                            >
                              <td className="px-4 py-2.5">{row.installmentNumber}</td>
                              <td className="px-4 py-2.5" dir="ltr">
                                {formatCurrency(row.installmentAmount, currencyUnit)}
                              </td>
                              <td className="px-4 py-2.5" dir="ltr">
                                {formatCurrency(row.interestShare, currencyUnit)}
                              </td>
                              <td className="px-4 py-2.5" dir="ltr">
                                {formatCurrency(row.principalShare, currencyUnit)}
                              </td>
                              <td className="px-4 py-2.5" dir="ltr">
                                {formatCurrency(row.remainingPrincipal, currencyUnit)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                  لطفاً مقادیر صحیحی برای اصل مبلغ و تعداد اقساط در سایدبار وارد کنید.
                </div>
              )}
            </section>
          )}

          {/* تب ۲: تخصیص سود سالانه (قاعده ۷۸) */}
          {activeTab === 'rule78' && (
            <section className="space-y-5">
              <h2 className="text-xl font-bold">
                📅 تقسیم و تخصیص سود بر اساس سال‌های مالی (قاعده ۷۸)
              </h2>
              <p className="text-sm sm:text-base leading-relaxed opacity-90">
                قاعده ۷۸ روشی پذیرفته شده برای تخصیص سود در حسابداری است که فرض
                می‌کند سودهای اولیه قرارداد وزن و مبالغ بزرگتری نسبت به ماه‌های
                آخر بازپرداخت دارند.
              </p>

              <div className="max-w-xs">
                <label className="mb-1.5 block text-sm font-medium">
                  تاریخ شروع و امضای قرارداد:
                </label>
                <input
                  type="date"
                  value={contractStartStr}
                  onChange={(e) => setContractStartStr(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--text-color)',
                  }}
                />
              </div>

              {loanPrincipal > 0 && totalInterestVal > 0 ? (
                rule78Rows.length > 0 ? (
                  <div className="space-y-4">
                    <p className="font-medium">
                      📊 <strong>جدول تراز توزیع سود سالانه:</strong>
                    </p>
                    <div
                      className="overflow-x-auto rounded-xl border"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <table className="w-full border-collapse text-right text-sm">
                        <thead
                          style={{
                            backgroundColor: 'var(--secondary-bg-color)',
                          }}
                        >
                          <tr>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              سال شمسی
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              تعداد اقساط سررسید شده
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              مجموع وزن اقساط
                            </th>
                            <th className="border-b px-4 py-3 font-semibold" style={{ borderColor: 'var(--border-color)' }}>
                              سود تخصیص‌یافته
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {rule78Rows.map((row) => (
                            <tr
                              key={row.jalaliYear}
                              className="border-b last:border-b-0"
                              style={{ borderColor: 'var(--border-color)' }}
                            >
                              <td className="px-4 py-2.5">{row.jalaliYear}</td>
                              <td className="px-4 py-2.5">{row.installmentCount}</td>
                              <td className="px-4 py-2.5">{row.weightSum}</td>
                              <td className="px-4 py-2.5" dir="ltr">
                                {formatCurrency(row.allocatedInterest, currencyUnit)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm leading-relaxed">
                      💡 <strong>تفسیر مالی:</strong> بر مبنای جدول بالا، کل سود
                      شما به ارزش{' '}
                      <strong>
                        {formatCurrency(totalInterestVal, currencyUnit)}
                      </strong>{' '}
                      به نسبت اوزان هر سال مالی تسهیم شد. این توزیع به واحد
                      مالی/حسابداری شرکت کمک می‌کند تا درآمد حاصل از تسهیلات را
                      در ترازنامه‌های سالانه خود به درستی شناسایی کند.
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm">
                    خطا در محاسبه توزیع قاعده ۷۸.
                  </div>
                )
              ) : (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm">
                  سود محاسبه شده در سایدبار صفر است، لذا توزیعی صورت نمی‌گیرد.
                </div>
              )}
            </section>
          )}

          {/* تب ۳: تسویه زودهنگام (تخفیف متمم) */}
          {activeTab === 'early' && (
            <section className="space-y-5">
              <h2 className="text-xl font-bold">
                💸 محاسبه مانده بدهی جهت تسویه پیش از موعد
              </h2>
              <p className="text-sm sm:text-base leading-relaxed opacity-90">
                هرگاه تسهیلات‌گیرنده تصمیم بگیرد کل بدهی خود را یک‌جا قبل از
                سررسید نهایی تسویه کند، مستحق دریافت تخفیف سود سال‌های آتی خواهد
                بود.
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    تعداد اقساط پرداخت شده تا کنون:
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={maxPaid}
                    step={1}
                    value={paidInstallments}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isFinite(val)) {
                        setPaidInstallmentsRaw(0);
                      } else {
                        setPaidInstallmentsRaw(
                          Math.min(maxPaid, Math.max(0, Math.trunc(val)))
                        );
                      }
                    }}
                    dir="ltr"
                    className="w-full rounded-lg border px-3 py-2 text-right text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--input-border)',
                      color: 'var(--text-color)',
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    روش محاسبه تخفیف تسویه زودهنگام:
                  </label>
                  <select
                    value={rebateMethod}
                    onChange={(e) =>
                      setRebateMethod(e.target.value as RebateMethod)
                    }
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--input-border)',
                      color: 'var(--text-color)',
                    }}
                  >
                    <option value="آیین‌نامه بانک مرکزی ایران (تخفیف ۹۰٪ سود آتی)">
                      آیین‌نامه بانک مرکزی ایران (تخفیف ۹۰٪ سود آتی)
                    </option>
                    <option value="فرمول ریاضی محض قاعده ۷۸ (تخفیف کامل)">
                      فرمول ریاضی محض قاعده ۷۸ (تخفیف کامل)
                    </option>
                  </select>
                </div>
              </div>

              {loanPrincipal > 0 && totalInterestVal > 0 ? (
                <div className="space-y-5">
                  <hr style={{ borderColor: 'var(--border-color)' }} />
                  <h3 className="text-lg font-bold">
                    💎 گزارش مالی تسویه زودهنگام
                  </h3>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <MetricCard
                      label="تعداد اقساط باقیمانده"
                      value={`${remainingTerm} قسط`}
                    />
                    <MetricCard
                      label="میزان تخفیف سود (کاهنده)"
                      value={formatCurrency(rebateVal, currencyUnit)}
                    />
                    <MetricCard
                      label="مبلغ خالص جهت تسویه نهایی"
                      value={formatCurrency(payoffAmountVal, currencyUnit)}
                    />
                  </div>

                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-relaxed">
                    📌 <strong>راهنمای پرداخت:</strong> برای تسویه کامل این
                    قرارداد، بجای پرداخت کل مبالغ سررسید نشده به ارزش{' '}
                    <strong>
                      {formatCurrency(
                        monthlyPayment * remainingTerm,
                        currencyUnit
                      )}
                    </strong>
                    ، شما فقط مبلغ{' '}
                    <strong>
                      {formatCurrency(payoffAmountVal, currencyUnit)}
                    </strong>{' '}
                    را واریز خواهید کرد.
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm">
                  ابتدا ورودی‌های معتبر در سایدبار وارد کنید.
                </div>
              )}
            </section>
          )}

          {/* تب ۴: محاسبه جریمه دیرکرد (وجه التزام) */}
          {activeTab === 'penalty' && (
            <section className="space-y-5">
              <h2 className="text-xl font-bold">
                ⚠️ محاسبه وجه التزام تأخیر تأدیه (جریمه دیرکرد)
              </h2>
              <p className="text-sm sm:text-base leading-relaxed opacity-90">
                طبق استانداردهای بانکداری بدون ربا در ایران، جریمه دیرکرد یا وجه
                التزام به منظور التزام تسهیلات‌گیرنده به تعهدات خود و بر اساس
                مانده بدهی معوق و تعداد روزهای واقعی تأخیر محاسبه می‌شود.
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center justify-between text-sm font-medium">
                    <span>نرخ جریمه دیرکرد / وجه التزام اضافی (٪)</span>
                    <span
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full border text-xs opacity-70 cursor-help"
                      style={{ borderColor: 'var(--border-color)' }}
                      title="در ایران وجه التزام معمولاً برابر است با (نرخ سود تسهیلات + نرخ جریمه دیرکرد که مصوب بانک مرکزی معمولاً ۶ درصد است)."
                    >
                      ؟
                    </span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={1}
                    value={customPenaltyRate}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCustomPenaltyRate(
                        Number.isFinite(val)
                          ? Math.min(20, Math.max(0, val))
                          : 0
                      );
                    }}
                    dir="ltr"
                    className="w-full rounded-lg border px-3 py-2 text-right text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--input-border)',
                      color: 'var(--text-color)',
                    }}
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      تعداد کل روزهای تاخیر واقعی قسط معوق:
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={delayDays}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDelayDays(
                          Number.isFinite(val) ? Math.max(1, Math.trunc(val)) : 1
                        );
                      }}
                      dir="ltr"
                      className="w-full rounded-lg border px-3 py-2 text-right text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      style={{
                        backgroundColor: 'var(--input-bg)',
                        borderColor: 'var(--input-border)',
                        color: 'var(--text-color)',
                      }}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-medium">
                        مبلغ بدهی معوق شده ({currencyUnit}):
                      </label>
                      {customOverdueAmt !== null && (
                        <button
                          type="button"
                          onClick={() => setCustomOverdueAmt(null)}
                          className="text-xs text-emerald-500 hover:underline cursor-pointer"
                        >
                          بازنشانی به مبلغ قسط
                        </button>
                      )}
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={effectiveOverdueAmt}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCustomOverdueAmt(
                          Number.isFinite(val) ? Math.max(0, val) : 0
                        );
                      }}
                      dir="ltr"
                      className="w-full rounded-lg border px-3 py-2 text-right text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      style={{
                        backgroundColor: 'var(--input-bg)',
                        borderColor: 'var(--input-border)',
                        color: 'var(--text-color)',
                      }}
                    />
                  </div>
                </div>
              </div>

              {loanPrincipal > 0 ? (
                <div className="space-y-5">
                  <hr style={{ borderColor: 'var(--border-color)' }} />
                  <h3 className="text-lg font-bold">🚨 نتیجه محاسبه خسارت</h3>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <MetricCard
                      label="نرخ موثر جریمه (سود + جریمه)"
                      value={`${effectiveRate} ٪`}
                    />
                    <MetricCard
                      label="مبلغ وجه التزام قابل پرداخت"
                      value={formatCurrency(calculatedPenalty, currencyUnit)}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm leading-relaxed">
                    📝 <strong>نکته قانونی:</strong> مبالغ دریافتی بابت وجه
                    التزام در سیستم بانکی ایران طبق موازین فقهی شرعی برای جلوگیری
                    از ربا، بر اساس شروط ضمن عقد دریافت شده و بخش عمده آن وجه
                    تنبیهی به حساب می‌آید.
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm">
                  ابتدا اطلاعات تسهیلات را در سایدبار تکمیل کنید.
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
