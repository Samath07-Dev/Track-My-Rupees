import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { formatPeriodLabel, shiftPeriod } from '../utils/transactionUtils';

const PERIOD_MODES = [
  { id: 'all', label: 'All' },
  { id: 'daily', label: 'Daily' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' }
];

export default function PeriodSelector({
  periodMode,
  setPeriodMode,
  selectedDate,
  setSelectedDate,
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
  availableYears = [],
  searchQuery = ''
}) {
  const handleShift = (direction) => {
    const updated = shiftPeriod(direction, periodMode, selectedDate, selectedMonth, selectedYear);
    if (updated.selectedDate) setSelectedDate(updated.selectedDate);
    if (updated.selectedMonth) setSelectedMonth(updated.selectedMonth);
    if (updated.selectedYear !== undefined) setSelectedYear(updated.selectedYear);
  };

  const periodLabel = formatPeriodLabel(periodMode, selectedDate, selectedMonth, selectedYear);
  const isSearchActive = Boolean(searchQuery.trim());

  return (
    <div className="period-selector-bar">
      <div className="period-tabs" role="tablist" aria-label="Tracking period">
        {PERIOD_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            role="tab"
            aria-selected={periodMode === mode.id}
            className={`period-tab ${periodMode === mode.id ? 'active' : ''}`}
            onClick={() => setPeriodMode(mode.id)}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div className="period-controls">
        {isSearchActive ? (
          <div className="period-search-notice">
            <Calendar size={14} />
            <span>Searching all periods for <strong>"{searchQuery.trim()}"</strong></span>
          </div>
        ) : periodMode !== 'all' ? (
          <>
            <button
              type="button"
              className="period-nav-btn"
              onClick={() => handleShift(-1)}
              title="Previous period"
              aria-label="Previous period"
            >
              <ChevronLeft size={16} />
            </button>

            {periodMode === 'daily' && (
              <input
                type="date"
                className="period-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Select date"
              />
            )}

            {periodMode === 'monthly' && (
              <input
                type="month"
                className="period-input"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Select month"
              />
            )}

            {periodMode === 'yearly' && (
              <select
                className="period-input"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                aria-label="Select year"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            )}

            <button
              type="button"
              className="period-nav-btn"
              onClick={() => handleShift(1)}
              title="Next period"
              aria-label="Next period"
            >
              <ChevronRight size={16} />
            </button>
          </>
        ) : (
          <span className="period-label-pill">
            <Calendar size={14} />
            {periodLabel}
          </span>
        )}
      </div>
    </div>
  );
}
