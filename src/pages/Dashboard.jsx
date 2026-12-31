import { useState, useEffect, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ArrowUpRight, ArrowDownRight, DollarSign, TrendingUp, PlusCircle, Wallet, SearchX } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import PeriodSelector from '../components/PeriodSelector';
import {
  toLocalDateInputValue,
  toLocalMonthInputValue,
  getAvailableYears,
  filterTransactionsByPeriod,
  getPreviousPeriodTransactions,
  calculateTotals,
  calculatePercentageChange,
  formatPeriodLabel,
  formatPreviousPeriodShortLabel,
  formatTransactionDate,
  matchesTransactionQuery,
  buildCashFlowSeries
} from '../utils/transactionUtils';

const COLORS = ['#818cf8', '#10b981', '#ef4444', '#f59e0b', '#94a3b8', '#a855f7'];

// Simple Animated Counter Component
const AnimatedCounter = ({ value, prefix = '' }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    const duration = 600;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplayValue(value * easeProgress);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    const frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [value]);

  return <span>{prefix}{Math.round(displayValue).toLocaleString()}</span>;
};

export default function Dashboard({ transactions = [], isDarkMode, searchQuery = '' }) {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const now = useMemo(() => new Date(), []);
  const [periodMode, setPeriodMode] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateInputValue(now));
  const [selectedMonth, setSelectedMonth] = useState(() => toLocalMonthInputValue(now));
  const [selectedYear, setSelectedYear] = useState(() => now.getFullYear());

  const txList = useMemo(() => (Array.isArray(transactions) ? transactions : []), [transactions]);
  const availableYears = useMemo(() => getAvailableYears(txList), [txList]);
  const hasSearchQuery = Boolean(searchQuery.trim());

  // When searchQuery is active, search across all periods (e.g. "July expense")
  // Otherwise, filter by the selected Daily / Monthly / Yearly / All period.
  const filteredTransactions = useMemo(() => {
    if (hasSearchQuery) {
      return txList.filter((t) => matchesTransactionQuery(t, searchQuery));
    }
    return filterTransactionsByPeriod(txList, periodMode, selectedDate, selectedMonth, selectedYear);
  }, [txList, hasSearchQuery, searchQuery, periodMode, selectedDate, selectedMonth, selectedYear]);

  const hasNoTransactionsAtAll = txList.length === 0 && !hasSearchQuery;
  const hasNoFilteredResults = filteredTransactions.length === 0 && !hasNoTransactionsAtAll;

  const { income: totalIncome, expense: totalExpense, balance: totalBalance } = useMemo(
    () => calculateTotals(filteredTransactions),
    [filteredTransactions]
  );

  // Real period-over-period comparison (hidden in All Time or Search mode)
  const prevTotals = useMemo(() => {
    if (hasSearchQuery || periodMode === 'all') return null;
    const prevTx = getPreviousPeriodTransactions(txList, periodMode, selectedDate, selectedMonth, selectedYear);
    return prevTx ? calculateTotals(prevTx) : null;
  }, [txList, hasSearchQuery, periodMode, selectedDate, selectedMonth, selectedYear]);

  const incomeChange = prevTotals ? calculatePercentageChange(totalIncome, prevTotals.income) : null;
  const expenseChange = prevTotals ? calculatePercentageChange(totalExpense, prevTotals.expense) : null;
  const prevLabel = formatPreviousPeriodShortLabel(periodMode);
  const periodLabel = hasSearchQuery
    ? `Search: "${searchQuery.trim()}"`
    : formatPeriodLabel(periodMode, selectedDate, selectedMonth, selectedYear);

  const pieData = useMemo(() => {
    const expenseByCategory = filteredTransactions
      .filter((t) => t.type?.toLowerCase() === 'expense')
      .reduce((acc, t) => {
        const key = t.category || 'Other';
        acc[key] = (acc[key] || 0) + (Number(t.amount) || 0);
        return acc;
      }, {});

    return Object.keys(expenseByCategory).map((key) => ({
      name: key,
      value: expenseByCategory[key]
    }));
  }, [filteredTransactions]);

  const chartSeries = useMemo(() => {
    // For daily/monthly/yearly/all, pass the appropriate source list
    const sourceList = hasSearchQuery ? filteredTransactions : txList;
    return buildCashFlowSeries(
      sourceList,
      periodMode,
      selectedDate,
      selectedMonth,
      selectedYear,
      user?.createdAt,
      hasSearchQuery
    );
  }, [hasSearchQuery, filteredTransactions, txList, periodMode, selectedDate, selectedMonth, selectedYear, user?.createdAt]);

  const chartTitle = hasSearchQuery
    ? 'Cash Flow Trends (Matching Results)'
    : periodMode === 'daily'
    ? 'Cash Flow (Prev Day vs Selected Day)'
    : periodMode === 'monthly'
    ? `Daily Cash Flow (${formatPeriodLabel('monthly', selectedDate, selectedMonth, selectedYear)})`
    : periodMode === 'yearly'
    ? `Monthly Cash Flow (${selectedYear})`
    : 'Cash Flow Trends';

  const axisColor = isDarkMode ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
    color: isDarkMode ? '#f1f5f9' : '#334155'
  };

  return (
    <div className="dashboard-grid">
      <div style={{ gridColumn: '1 / -1' }}>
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
      </div>

      {/* Empty State for brand new users */}
      {hasNoTransactionsAtAll && (
        <div style={{
          gridColumn: '1 / -1',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 20px',
          textAlign: 'center',
          background: 'var(--bg-card)',
          borderRadius: '24px',
          border: '2px dashed var(--border-color)',
          gap: '20px'
        }}>
          <div style={{
            width: '80px', height: '80px', borderRadius: '24px',
            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 10px 30px rgba(99,102,241,0.3)'
          }}>
            <Wallet size={36} color="white" />
          </div>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>Welcome! Your wallet is ready 🎉</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '380px', lineHeight: 1.6 }}>
              You don&apos;t have any transactions yet. Add your first income or expense to start tracking your finances.
            </p>
          </div>
          <button
            onClick={() => navigate('/add-expense')}
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '14px 28px', fontSize: '15px' }}
          >
            <PlusCircle size={20} />
            Add Your First Transaction
          </button>
        </div>
      )}

      {/* No matching results state for search or empty period */}
      {hasNoFilteredResults && (
        <div className="card" style={{
          gridColumn: '1 / -1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          padding: '20px 24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <SearchX size={24} color="var(--text-muted)" />
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)' }}>
                No transactions found for {periodLabel}
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
                {hasSearchQuery
                  ? 'Try searching a month name (e.g. "July"), type ("July expense"), year ("2026"), or category.'
                  : 'Try switching to another date, month, year, or view All Time.'}
              </p>
            </div>
          </div>
          {!hasSearchQuery && periodMode !== 'all' && (
            <button
              type="button"
              className="period-tab active"
              onClick={() => setPeriodMode('all')}
            >
              Show All Time
            </button>
          )}
        </div>
      )}

      <div className="summary-cards-wrapper">
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'linear-gradient(135deg, var(--primary), #b4b4ff)', padding: '18px', borderRadius: '50%', color: 'white', boxShadow: '0 8px 16px rgba(99, 102, 241, 0.3)' }}>
            <DollarSign size={28} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="card-title" style={{ marginBottom: '4px' }}>
              {hasSearchQuery || periodMode !== 'all' ? `Balance (${periodLabel})` : 'Total Balance'}
            </div>
            <h2 style={{ fontSize: '32px', color: 'var(--text-main)', fontWeight: 700, letterSpacing: '-1px', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
              <AnimatedCounter value={totalBalance} prefix="₹" />
            </h2>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'linear-gradient(135deg, #10b981, #34d399)', padding: '18px', borderRadius: '50%', color: 'white', boxShadow: '0 8px 16px rgba(16, 185, 129, 0.3)' }}>
            <ArrowUpRight size={28} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="card-title" style={{ marginBottom: '4px' }}>
              {hasSearchQuery || periodMode !== 'all' ? 'Income' : 'Total Income'}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', width: '100%', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '32px', color: 'var(--text-main)', fontWeight: 700, letterSpacing: '-1px' }}>
                <AnimatedCounter value={totalIncome} prefix="₹" />
              </h2>
              {incomeChange !== null && (
                <span
                  title={prevLabel}
                  style={{
                    display: 'flex', alignItems: 'center', fontSize: '12px', fontWeight: 600,
                    color: incomeChange >= 0 ? 'var(--success)' : 'var(--danger)',
                    background: incomeChange >= 0 ? 'var(--success-light)' : 'var(--danger-light)',
                    padding: '4px 8px', borderRadius: '20px'
                  }}
                >
                  <TrendingUp size={13} style={{ marginRight: '4px' }} />
                  {incomeChange >= 0 ? '+' : ''}{incomeChange.toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: 'linear-gradient(135deg, #ef4444, #f87171)', padding: '18px', borderRadius: '50%', color: 'white', boxShadow: '0 8px 16px rgba(239, 68, 68, 0.3)' }}>
            <ArrowDownRight size={28} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="card-title" style={{ marginBottom: '4px' }}>
              {hasSearchQuery || periodMode !== 'all' ? 'Expenses' : 'Total Expenses'}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', width: '100%', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '32px', color: 'var(--text-main)', fontWeight: 700, letterSpacing: '-1px' }}>
                <AnimatedCounter value={totalExpense} prefix="₹" />
              </h2>
              {expenseChange !== null && (
                <span
                  title={prevLabel}
                  style={{
                    display: 'flex', alignItems: 'center', fontSize: '12px', fontWeight: 600,
                    color: expenseChange <= 0 ? 'var(--success)' : 'var(--danger)',
                    background: expenseChange <= 0 ? 'var(--success-light)' : 'var(--danger-light)',
                    padding: '4px 8px', borderRadius: '20px'
                  }}
                >
                  {expenseChange >= 0 ? <ArrowUpRight size={13} style={{ marginRight: '4px' }} /> : <ArrowDownRight size={13} style={{ marginRight: '4px' }} />}
                  {expenseChange >= 0 ? '+' : ''}{expenseChange.toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="charts-wrapper">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '28px' }}>
          {/* Animated Line Chart */}
          <div className="card" style={{ gridColumn: 'span 7' }}>
            <h3 className="card-title">{chartTitle}</h3>
            <div style={{ height: '320px', width: '100%', marginTop: '20px', display: 'flex' }}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={chartSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: axisColor, fontSize: 13 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: axisColor, fontSize: 13 }} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ fontWeight: 600 }} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Line type="monotone" dataKey="income" stroke="var(--success)" strokeWidth={4} activeDot={{ r: 8, strokeWidth: 0 }} dot={{ r: 4, strokeWidth: 2 }} animationDuration={1000} />
                  <Line type="monotone" dataKey="expense" stroke="var(--danger)" strokeWidth={4} activeDot={{ r: 8, strokeWidth: 0 }} dot={{ r: 4, strokeWidth: 2 }} animationDuration={1000} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Chart */}
          <div className="card" style={{ gridColumn: 'span 5' }}>
            <h3 className="card-title">Expense Breakdown</h3>
            <div style={{ height: '320px', width: '100%', marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {pieData.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No expenses to display for this view.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={110}
                      paddingAngle={8}
                      dataKey="value"
                      stroke="none"
                      cornerRadius={6}
                      animationDuration={1000}
                      animationEasing="ease-out"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: isDarkMode ? '#fff' : '#000', fontWeight: 600 }} />
                    <Legend iconType="circle" verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="card" style={{ padding: '14px', maxWidth: '900px', margin: '0 auto', width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
            <h3 className="card-title" style={{ margin: 0 }}>
              {hasSearchQuery ? `Matching Transactions (${filteredTransactions.length})` : `Recent Transactions (${periodLabel})`}
            </h3>
            {filteredTransactions.length > 5 && (
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                View all →
              </button>
            )}
          </div>
          <div className="table-wrapper">
            {filteredTransactions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', padding: '20px 0', textAlign: 'center' }}>
                {hasSearchQuery ? `No matching transactions found for "${searchQuery.trim()}".` : 'No transactions for this period.'}
              </p>
            ) : (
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
                  {filteredTransactions.slice(0, 5).map((t) => {
                    const typeLower = (t.type || 'expense').toLowerCase();
                    const categoryName = t.category || 'Other';
                    const CategoryIcon = categoryName === 'Food' ? '🍔' : categoryName === 'Home Rent' ? '🏠' : categoryName === 'Salary' ? '💼' : categoryName === 'Transport' ? '🚗' : categoryName === 'Shopping' ? '🛍️' : '📁';
                    return (
                      <tr key={t._id}>
                        <td style={{ color: 'var(--text-muted)' }}>{formatTransactionDate(t.date)}</td>
                        <td style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '18px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', background: 'var(--bg-main)' }}>{CategoryIcon}</span>
                          <div>
                            <div>{categoryName}</div>
                            {t.description && (
                              <div style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-muted)' }}>{t.description}</div>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`badge badge-${typeLower}`}>
                            {typeLower.charAt(0).toUpperCase() + typeLower.slice(1)}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, color: typeLower === 'income' ? 'var(--success)' : 'var(--danger)', textAlign: 'right' }}>
                          {typeLower === 'income' ? '+' : '-'}₹{(Number(t.amount) || 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
