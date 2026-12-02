import React from 'react';
import { CalcMethod } from '../utils/calculations';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  currencyUnit: string;
  calcMethod: CalcMethod;
  onCalcMethodChange: (val: CalcMethod) => void;
  rawPrice: number;
  onRawPriceChange: (val: number) => void;
  downPct: number;
  onDownPctChange: (val: number) => void;
  monthsInput: number;
  onMonthsInputChange: (val: number) => void;
  annualRateInput: number;
  onAnnualRateInputChange: (val: number) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  currencyUnit,
  calcMethod,
  onCalcMethodChange,
  rawPrice,
  onRawPriceChange,
  downPct,
  onDownPctChange,
  monthsInput,
  onMonthsInputChange,
  annualRateInput,
  onAnnualRateInputChange,
}) => {
  const clampNumber = (val: number, min: number, max?: number) => {
    if (!Number.isFinite(val)) return min;
    let clamped = Math.max(min, val);
    if (max !== undefined) {
      clamped = Math.min(max, clamped);
    }
    return clamped;
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 right-0 z-30 h-screen shrink-0 overflow-y-auto border-l transition-all duration-200 ${
          isOpen
            ? 'w-80 translate-x-0 px-5 py-6'
            : 'w-0 translate-x-full md:translate-x-0 overflow-hidden px-0 py-6 border-l-0'
        }`}
        style={{
          backgroundColor: 'var(--secondary-bg-color)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="min-w-[17rem]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">🛠️ تنظیمات پایه قرارداد</h2>
            <button
              type="button"
              onClick={onToggle}
              className="rounded-lg px-2 py-1 text-sm opacity-75 hover:opacity-100 cursor-pointer"
              title="بستن سایدبار"
            >
              ✕
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label className="mb-1.5 flex items-center justify-between font-medium">
                <span>روش محاسبه سود و اقساط:</span>
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full border text-xs opacity-70 cursor-help"
                  style={{ borderColor: 'var(--border-color)' }}
                  title="فرمول آنوئیته مبتنی بر ارزش زمانی پول است در حالی که فرمول سنتی به صورت خطی سود را تقسیم می‌کند."
                >
                  ؟
                </span>
              </label>
              <select
                value={calcMethod}
                onChange={(e) => onCalcMethodChange(e.target.value as CalcMethod)}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  borderColor: 'var(--input-border)',
                  color: 'var(--text-color)',
                }}
              >
                <option value="آنوئیته (فرمول نوین)">آنوئیته (فرمول نوین)</option>
                <option value="فرمول سنتی بانک مرکزی ایران">
                  فرمول سنتی بانک مرکزی ایران
                </option>
              </select>
            </div>

            <hr style={{ borderColor: 'var(--border-color)' }} />

            <div>
              <label className="mb-1.5 block font-medium">
                قیمت نقدی کالا ({currencyUnit})
              </label>
              <input
                type="number"
                min={0}
                step={100000}
                value={rawPrice}
                onChange={(e) =>
                  onRawPriceChange(clampNumber(Number(e.target.value), 0))
                }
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
              <label className="mb-1.5 block font-medium">
                درصد پیش‌پرداخت مشتری (٪)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={downPct}
                onChange={(e) =>
                  onDownPctChange(clampNumber(Number(e.target.value), 0, 100))
                }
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
              <label className="mb-1.5 block font-medium">
                مدت زمان بازپرداخت (ماه)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                step={1}
                value={monthsInput}
                onChange={(e) =>
                  onMonthsInputChange(
                    Math.trunc(clampNumber(Number(e.target.value), 1, 120))
                  )
                }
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
              <label className="mb-1.5 block font-medium">
                نرخ سود سالانه تسهیلات (٪)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={annualRateInput}
                onChange={(e) =>
                  onAnnualRateInputChange(
                    clampNumber(Number(e.target.value), 0, 100)
                  )
                }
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
      </aside>
    </>
  );
};
