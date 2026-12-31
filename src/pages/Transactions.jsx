import { useState, useMemo } from 'react';
import { Filter, Calendar, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import PeriodSelector from '../components/PeriodSelector';
import {
  toLocalDateInputValue,
  toLocalMonthInputValue,
  getAvailableYears,
  filterTransactionsByPeriod,
  calculateTotals,
  formatPeriodLabel,
  formatTransactionDate,
  matchesTransactionQuery
} from '../utils/transactionUtils';

export default function Transactions({ transactions = [], searchQuery = '' }) {
  const now = useMemo(() => new Date(), []);
  const [filterType, setFilterType] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [periodMode, setPeriodMode] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateInputValue(now));
  const [selectedMonth, setSelectedMonth] = useState(() => toLocalMonthInputValue(now));
  const [selectedYear, setSelectedYear] = useState(() => now.getFullYear());

  const txList = useMemo(() => (Array.isArray(transactions) ? transactions : []), [transactions]);
  const availableYears = useMemo(() => getAvailableYears(txList), [txList]);
  const allCategories = useMemo(
    () => ['All', ...new Set(txList.map((t) => t.category).filter(Boolean))],
    [txList]
  );

  const hasSearchQuery = Boolean(searchQuery.trim());

  const filteredTransactions = useMemo(() => {
    const baseList = hasSearchQuery
      ? txList.filter((t) => matchesTransactionQuery(t, searchQuery))
      : filterTransactionsByPeriod(txList, periodMode, selectedDate, selectedMonth, selectedYear);

    return baseList.filter((t) => {
      const typeLower = (t.type || '').toLowerCase();
      const matchesType = filterType === 'All' || typeLower === filterType.toLowerCase();
      const matchesCategory = filterCategory === 'All' || t.category === filterCategory;
      return matchesType && matchesCategory;
    });
  }, [txList, hasSearchQuery, searchQuery, periodMode, selectedDate, selectedMonth, selectedYear, filterType, filterCategory]);

  const { income, expense, balance } = useMemo(
    () => calculateTotals(filteredTransactions),
    [filteredTransactions]
  );

  const periodLabel = hasSearchQuery
    ? `Results for "${searchQuery.trim()}"`
    : formatPeriodLabel(periodMode, selectedDate, selectedMonth, selectedYear);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PeriodSelector
        periodMode={periodMode}
        setPeriodMode={setPeriodMode}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        availableYears={availableYears}
        searchQuery={searchQuery}
      />

      <div className="card" style={{ minHeight: '70vh' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-main)', letterSpacing: '-0.5px' }}>Transaction History</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
              Showing <strong>{periodLabel}</strong> — search by month, year, type (e.g. &quot;July expense&quot;), category, or amount.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-main)', padding: '6px', borderRadius: 'var(--radius-md)', border: '1px solid var(--card-border)' }}>
              <Filter size={16} color="var(--text-muted)" style={{ margin: '0 4px' }} />
              <select
                className="form-control"
                style={{ padding: '8px 40px 8px 16px', border: 'none', background: 'transparent', boxShadow: 'none' }}
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="All">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>

              <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--card-border)' }}></div>

              <select
                className="form-control"
                style={{ padding: '8px 40px 8px 16px', border: 'none', background: 'transparent', boxShadow: 'none' }}
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Summary Strip for Active Period / Search */}
        <div className="period-summary-strip">
          <div className="period-summary-item">
            <span className="period-summary-label">Income</span>
            <span className="period-summary-value" style={{ color: 'var(--success)' }}>
              +₹{income.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="period-summary-item">
            <span className="period-summary-label">Expenses</span>
            <span className="period-summary-value" style={{ color: 'var(--danger)' }}>
              -₹{expense.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="period-summary-item">
            <span className="period-summary-label">Net Balance</span>
            <span className="period-summary-value">
              {balance < 0 ? '-' : ''}₹{Math.abs(balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="period-summary-item">
            <span className="period-summary-label">Transactions</span>
            <span className="period-summary-value">{filteredTransactions.length}</span>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((t) => {
                  const typeLower = (t.type || 'expense').toLowerCase();
                  const categoryName = t.category || 'Other';
                  const CategoryIcon = categoryName === 'Food' ? '🍔' : categoryName === 'Home Rent' ? '🏠' : categoryName === 'Salary' ? '💼' : categoryName === 'Transport' ? '🚗' : categoryName === 'Shopping' ? '🛍️' : '📁';
                  return (
                    <tr key={t._id}>
                      <td style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Calendar size={14} />
                        {formatTransactionDate(t.date)}
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '10px', background: 'var(--bg-main)' }}>{CategoryIcon}</span>
                          <div>
                            <div>{categoryName}</div>
                            {t.description && (
                              <div style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-muted)' }}>{t.description}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${typeLower}`}>
                          {typeLower === 'income' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />} {typeLower.charAt(0).toUpperCase() + typeLower.slice(1)}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: typeLower === 'income' ? 'var(--success)' : 'var(--text-main)', textAlign: 'right', fontSize: '15px' }}>
                        {typeLower === 'income' ? '+' : '-'}₹{(Number(t.amount) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                      <p style={{ fontSize: '16px', fontWeight: 500 }}>No transactions found</p>
                      <p style={{ fontSize: '14px' }}>
                        {hasSearchQuery
                          ? `No results for "${searchQuery.trim()}". Try e.g. "July", "July expense", or "2026".`
                          : 'No transactions in this period. Try changing the date, month, year, or filter.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
