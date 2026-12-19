import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  ListOrdered,
  TrendingUp,
  Wallet,
  CreditCard,
  PiggyBank,
  FileBarChart2,
  Sparkles,
  Settings,
  Menu,
  X,
  Trash2,
  Download,
  Calendar,
  Database,
  Copy,
  Check,
  Mail,
  LogIn,
  LogOut,
  UserCircle,
  Clock,
  Send
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';

// --- Helper Formatters ---
const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const copyTextSafely = async (text) => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below when Clipboard API is blocked by iframe permissions policy
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

const PAYMENT_METHODS = ['UPI', 'Cash', 'Credit Card', 'Debit Card', 'Net Banking'];
const PIE_COLORS = ['#059669', '#2563eb', '#f59e0b', '#e11d48', '#7c3aed'];

const CATEGORY_MAP = {
  Travel: ['Auto', 'Bus/Cab/Bike', 'Metro/Train'],
  Food: ['Breakfast', 'Lunch', 'Dinner'],
  Shopping: ['Fashions Expense'],
  Miscellaneous: ['Others']
};

const SALARY_PROFILES = [
  {
    id: 'prof-a',
    name: 'Profile A: Previous Salary Structure',
    period: 'Up to December 2026',
    salary: 35000,
    items: [
      { label: 'Send to Home', amount: 17000 },
      { label: 'EMI Allocation', amount: 16971 },
      { label: 'Food & Expenses', amount: 6000 },
      { label: 'Recharges', amount: 1000 },
      { label: 'Savings', amount: 2258 }
    ]
  },
  {
    id: 'prof-b',
    name: 'Profile B: New Salary Structure',
    period: 'From January 2027',
    salary: 53300,
    items: [
      { label: 'Send to Home', amount: 20000 },
      { label: 'Total EMIs (Card + Bike + Kiran)', amount: 22913 },
      { label: 'Room Rent', amount: 5500 },
      { label: 'Food (₹250/day)', amount: 7500 },
      { label: 'Recharges', amount: 1000 }
    ]
  }
];

const INITIAL_EXPENSES = [
  { id: 'e1', date: '2026-12-18', description: 'Auto to Office', category: 'Travel', subCategory: 'Auto', amount: 50, paymentMethod: 'UPI', remarks: 'Morning commute' },
  { id: 'e2', date: '2026-12-18', description: 'Coffee', category: 'Food', subCategory: 'Breakfast', amount: 20, paymentMethod: 'UPI', remarks: '' },
  { id: 'e3', date: '2026-12-18', description: 'Lunch', category: 'Food', subCategory: 'Lunch', amount: 58, paymentMethod: 'UPI', remarks: 'Office canteen' },
  { id: 'e4', date: '2026-12-18', description: 'Dinner', category: 'Food', subCategory: 'Dinner', amount: 100, paymentMethod: 'Cash', remarks: '' },
  { id: 'e5', date: '2026-12-18', description: 'Shopping', category: 'Shopping', subCategory: 'Fashions Expense', amount: 500, paymentMethod: 'Credit Card', remarks: 'T-shirt' }
];

const INITIAL_INCOMES = [
  { id: 'i1', date: '2026-12-01', source: 'Monthly Salary', amount: 35000, type: 'Salary', paymentMethod: 'Net Banking', remarks: 'Profile A: Dec 2026' }
];

const INITIAL_BUDGETS = [
  { category: 'Food', planned: 6000 },
  { category: 'Travel', planned: 2000 },
  { category: 'Shopping', planned: 1500 },
  { category: 'Miscellaneous', planned: 1000 }
];

const INITIAL_EMIS = [
  { id: 'home-remit', name: 'Send to Home', amount: 17000, tenure: 'Monthly (flexible)', status: 'Pending', editable: true },
  { id: 'emi-1', name: 'Card EMI', amount: 3802, tenure: 'Monthly', status: 'Pending' },
  { id: 'emi-2', name: 'Card EMI', amount: 1111, tenure: 'Up to March', status: 'Pending' },
  { id: 'emi-3', name: 'Bike EMI', amount: 8000, tenure: 'From February', status: 'Upcoming' },
  { id: 'emi-4', name: 'Card EMI', amount: 6000, tenure: 'Up to March', status: 'Pending' },
  { id: 'emi-5', name: 'Kiran EMI', amount: 4000, tenure: 'Up to September', status: 'Pending' }
];

const INITIAL_SAVINGS = [
  { id: 's1', name: 'Emergency Fund', target: 50000, saved: 2258 },
  { id: 's2', name: 'Personal Savings', target: 25000, saved: 5000 }
];

const SUPABASE_SQL_SCHEMA = `-- My Finance – Supabase PostgreSQL Schema with RLS
create table if not exists expense_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  tx_date date not null,
  description text not null,
  category text not null,
  sub_category text,
  amount numeric(12,2) not null check (amount >= 0),
  payment_method text not null,
  remarks text,
  created_at timestamptz default now()
);
alter table expense_transactions enable row level security;
create policy "Users manage own expenses" on expense_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists income_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  tx_date date not null,
  source text not null,
  amount numeric(12,2) not null check (amount >= 0),
  type text not null,
  payment_method text,
  remarks text,
  created_at timestamptz default now()
);
alter table income_transactions enable row level security;
create policy "Users manage own income" on income_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists emi_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  amount numeric(12,2) not null,
  tenure text,
  status text default 'Pending',
  created_at timestamptz default now()
);
alter table emi_records enable row level security;
create policy "Users manage own EMIs" on emi_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`;

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Core Financial State
  const [salaryProfiles] = useState(SALARY_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState('prof-a');
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [incomes, setIncomes] = useState(INITIAL_INCOMES);
  const [budgets, setBudgets] = useState(INITIAL_BUDGETS);
  const [emis, setEmis] = useState(INITIAL_EMIS);
  const [savingsGoals, setSavingsGoals] = useState(INITIAL_SAVINGS);

  // Supabase Connection & Sync State
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState('');
  const [supabaseStatus, setSupabaseStatus] = useState('disconnected');
  const [supabaseError, setSupabaseError] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  // Form, Filter, AI, Email & Auth State
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [newExpense, setNewExpense] = useState({
    date: '2026-12-18',
    description: '',
    category: 'Food',
    subCategory: 'Lunch',
    amount: '',
    paymentMethod: 'UPI',
    remarks: ''
  });
  const [newIncome, setNewIncome] = useState({ source: '', amount: '', type: 'Bonus' });
  const [filterCategory, setFilterCategory] = useState('All');
  const [aiMessages, setAiMessages] = useState([
    { role: 'assistant', text: 'Hi! Ask me about your spending, savings plan, or whether you can afford a purchase.' }
  ]);
  const [aiInput, setAiInput] = useState('');
  const [emailConfig, setEmailConfig] = useState({
    recipient: 'you@example.com',
    dailyMidnight: true,
    weeklySummary: true,
    monthlySummary: true
  });
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [copiedCron, setCopiedCron] = useState(false);
  const [currentUser, setCurrentUser] = useState({ name: 'Demo User', email: 'you@example.com' });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });

  // Load saved backup from browser storage on first load (graceful offline DB)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('my_finance_db_v1');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.activeProfileId) setActiveProfileId(saved.activeProfileId);
      if (Array.isArray(saved.expenses)) setExpenses(saved.expenses);
      if (Array.isArray(saved.incomes)) setIncomes(saved.incomes);
      if (Array.isArray(saved.budgets)) setBudgets(saved.budgets);
      if (Array.isArray(saved.emis)) setEmis(saved.emis);
      if (Array.isArray(saved.savingsGoals)) setSavingsGoals(saved.savingsGoals);
      setSyncMessage('Loaded saved data');
    } catch {
      // Ignore invalid stored state
    }
  }, []);

  // Auto-save whenever financial data changes
  useEffect(() => {
    try {
      const payload = { activeProfileId, expenses, incomes, budgets, emis, savingsGoals, updatedAt: new Date().toISOString() };
      localStorage.setItem('my_finance_db_v1', JSON.stringify(payload));
      setSyncMessage(`Saved ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
    } catch {
      // Ignore storage quota errors
    }
  }, [activeProfileId, expenses, incomes, budgets, emis, savingsGoals]);

  const handleExportBackupJSON = () => {
    const payload = { activeProfileId, expenses, incomes, budgets, emis, savingsGoals, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-finance-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Derived Financial Metrics ---
  const totalIncome = useMemo(() => incomes.reduce((s, i) => s + Number(i.amount), 0), [incomes]);
  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + Number(e.amount), 0), [expenses]);
  const totalEmi = useMemo(() => emis.reduce((s, e) => s + Number(e.amount), 0), [emis]);
  const paidEmi = useMemo(
    () => emis.filter((e) => e.status === 'Paid').reduce((s, e) => s + Number(e.amount), 0),
    [emis]
  );
  const remainingBalance = totalIncome - totalExpenses - paidEmi;
  const totalSavings = useMemo(() => savingsGoals.reduce((s, g) => s + Number(g.saved), 0), [savingsGoals]);
  const totalPlannedBudget = useMemo(() => budgets.reduce((s, b) => s + Number(b.planned), 0), [budgets]);
  const budgetUtilisation = totalPlannedBudget > 0 ? Math.round((totalExpenses / totalPlannedBudget) * 100) : 0;

  const categoryTotals = useMemo(() => {
    const map = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  const dailyTrend = useMemo(() => {
    const map = {};
    expenses.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + Number(e.amount);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date: formatDate(date), amount }));
  }, [expenses]);

  const filteredExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const matchesCat = filterCategory === 'All' || e.category === filterCategory;
        const matchesMonth = !selectedMonth || (e.date && e.date.startsWith(selectedMonth));
        return matchesCat && matchesMonth;
      }),
    [expenses, filterCategory, selectedMonth]
  );

  // --- Handlers ---
  const handleSwitchProfile = (profileId) => {
    setActiveProfileId(profileId);
    if (profileId === 'prof-b') {
      setExpenses([]);
      setIncomes([
        { id: 'i-b', date: '2027-01-01', source: 'Monthly Salary', amount: 53300, type: 'Salary', paymentMethod: 'Net Banking', remarks: 'Profile B: New Salary' }
      ]);
      setBudgets([
        { category: 'Food', planned: 7500 },
        { category: 'Travel', planned: 2500 },
        { category: 'Shopping', planned: 1500 },
        { category: 'Miscellaneous', planned: 1000 }
      ]);
      setEmis(
        INITIAL_EMIS.map((em) =>
          em.id === 'home-remit' ? { ...em, amount: 20000, status: 'Pending' } : { ...em, status: 'Pending' }
        )
      );
    } else {
      setExpenses(INITIAL_EXPENSES);
      setIncomes(INITIAL_INCOMES);
      setBudgets(INITIAL_BUDGETS);
      setEmis(INITIAL_EMIS);
    }
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpense.amount || !newExpense.description) return;
    setExpenses((prev) => [{ ...newExpense, id: `e-${Date.now()}`, amount: Number(newExpense.amount) }, ...prev]);
    setNewExpense((prev) => ({ ...prev, description: '', amount: '', remarks: '' }));
    setActiveTab('transactions');
  };

  const handleAddIncome = (e) => {
    e.preventDefault();
    if (!newIncome.amount || !newIncome.source) return;
    setIncomes((prev) => [
      { ...newIncome, id: `i-${Date.now()}`, date: new Date().toISOString().slice(0, 10), amount: Number(newIncome.amount) },
      ...prev
    ]);
    setNewIncome({ source: '', amount: '', type: 'Bonus' });
  };

  const toggleEmiStatus = (id) => {
    const order = ['Pending', 'Upcoming', 'Paid'];
    setEmis((prev) =>
      prev.map((em) => (em.id === id ? { ...em, status: order[(order.indexOf(em.status) + 1) % order.length] } : em))
    );
  };

  const handleUpdateEmiAmount = (id, val) => {
    setEmis((prev) => prev.map((em) => (em.id === id ? { ...em, amount: Math.max(0, Number(val) || 0) } : em)));
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Description', 'Category', 'Subcategory', 'Amount', 'Payment Method', 'Remarks'];
    const rows = expenses.map((e) => [e.date, e.description, e.category, e.subCategory || '', e.amount, e.paymentMethod, e.remarks || '']);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-finance-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setCurrentUser({ name: authForm.name || authForm.email.split('@')[0], email: authForm.email });
    setAuthModalOpen(false);
    setAuthForm({ name: '', email: '', password: '' });
  };

  const handleAiSend = (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const q = aiInput.trim();
    const topCat = [...categoryTotals].sort((a, b) => b.value - a.value)[0];
    let reply = `Based on your current records: Income is ${formatINR(totalIncome)}, total expenses are ${formatINR(totalExpenses)}, and remaining balance is ${formatINR(remainingBalance)}.`;
    if (q.toLowerCase().includes('save') || q.toLowerCase().includes('reduce')) {
      reply += topCat
        ? ` Your highest spending category is ${topCat.name} (${formatINR(topCat.value)}). Reducing it by 15% could save ~${formatINR(Math.round(topCat.value * 0.15))} this month.`
        : ' Keep logging daily expenses so I can suggest targeted savings.';
    } else if (q.toLowerCase().includes('afford')) {
      reply += ` With ${formatINR(remainingBalance)} remaining (before ${formatINR(totalEmi)} total EMI commitments), keep discretionary purchases small until fixed obligations are paid.`;
    }
    setAiMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'assistant', text: reply }]);
    setAiInput('');
  };

  const navItems = [
    { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
    { id: 'add-expense', label: 'Add Expense', icon: PlusCircle },
    { id: 'transactions', label: 'Daily Transactions', icon: ListOrdered },
    { id: 'income', label: 'Income Management', icon: TrendingUp },
    { id: 'budgets', label: 'Monthly Budget', icon: Wallet },
    { id: 'emis', label: 'Fixed & EMIs', icon: CreditCard },
    { id: 'savings', label: 'Savings Tracker', icon: PiggyBank },
    { id: 'reports', label: 'Reports & Export', icon: FileBarChart2 },
    { id: 'ai-advisor', label: 'AI Finance Advisor', icon: Sparkles },
    { id: 'settings', label: 'Settings & Supabase', icon: Settings }
  ];

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Monthly Income</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatINR(totalIncome)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Daily Expenses</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{formatINR(totalExpenses)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Remaining Balance</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{formatINR(remainingBalance)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Paid EMIs deducted: {formatINR(paidEmi)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total EMI Commitments</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{formatINR(totalEmi)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">Category-wise Expenses</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryTotals} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {categoryTotals.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(val)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">Daily Expense Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Line type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="font-semibold text-emerald-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" /> AI Finance Snapshot
          </h4>
          <p className="text-xs text-emerald-800 mt-1">
            Budget utilisation is <strong>{budgetUtilisation}%</strong>. Total savings tracked: <strong>{formatINR(totalSavings)}</strong>.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('ai-advisor')}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl w-fit"
        >
          Ask AI Advisor
        </button>
      </div>
    </div>
  );

  const renderAddExpense = () => (
    <div className="max-w-2xl bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <h3 className="font-semibold text-slate-900 mb-4">Add Daily Expense</h3>
      <form onSubmit={handleAddExpense} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              required
              value={newExpense.date}
              onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹)</label>
            <input
              type="number"
              min="1"
              required
              placeholder="e.g. 120"
              value={newExpense.amount}
              onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <input
            type="text"
            required
            placeholder="e.g. Office Lunch"
            value={newExpense.description}
            onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={newExpense.category}
              onChange={(e) => {
                const cat = e.target.value;
                setNewExpense({ ...newExpense, category: cat, subCategory: CATEGORY_MAP[cat][0] });
              }}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            >
              {Object.keys(CATEGORY_MAP).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subcategory</label>
            <select
              value={newExpense.subCategory}
              onChange={(e) => setNewExpense({ ...newExpense, subCategory: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            >
              {(CATEGORY_MAP[newExpense.category] || []).map((sc) => (
                <option key={sc} value={sc}>{sc}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
            <select
              value={newExpense.paymentMethod}
              onChange={(e) => setNewExpense({ ...newExpense, paymentMethod: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
          <input
            type="text"
            placeholder="Optional notes"
            value={newExpense.remarks}
            onChange={(e) => setNewExpense({ ...newExpense, remarks: e.target.value })}
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold">
          Save Expense
        </button>
      </form>
    </div>
  );

  const renderTransactions = () => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-slate-900">Daily Transactions</h3>
        <div className="flex items-center gap-2">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="text-xs border border-slate-300 rounded-xl px-3 py-1.5"
          >
            <option value="All">All Categories</option>
            {Object.keys(CATEGORY_MAP).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            onClick={handleExportCSV}
            className="text-xs px-3 py-1.5 bg-slate-900 text-white rounded-xl flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredExpenses.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDate(e.date)}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{e.description}</div>
                  {e.remarks && <div className="text-xs text-slate-400">{e.remarks}</div>}
                </td>
                <td className="px-4 py-3 text-xs">
                  <span className="px-2 py-1 bg-slate-100 rounded-lg font-medium">{e.category}</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{e.paymentMethod}</td>
                <td className="px-4 py-3 text-right font-semibold text-rose-600">{formatINR(e.amount)}</td>
                <td className="px-4 py-3 text-center">
                  <button
                    onClick={() => setExpenses((prev) => prev.filter((item) => item.id !== e.id))}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderIncome = () => (
    <div className="space-y-6">
      <form onSubmit={handleAddIncome} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Source</label>
          <input
            type="text"
            required
            placeholder="Bonus / Freelance"
            value={newIncome.source}
            onChange={(e) => setNewIncome({ ...newIncome, source: e.target.value })}
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹)</label>
          <input
            type="number"
            required
            min="1"
            value={newIncome.amount}
            onChange={(e) => setNewIncome({ ...newIncome, amount: e.target.value })}
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
          <select
            value={newIncome.type}
            onChange={(e) => setNewIncome({ ...newIncome, type: e.target.value })}
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
          >
            <option>Salary</option>
            <option>Bonus</option>
            <option>Freelance</option>
            <option>Other Income</option>
          </select>
        </div>
        <button type="submit" className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold">
          Add Income
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {incomes.map((inc) => (
              <tr key={inc.id}>
                <td className="px-4 py-3 text-slate-600">{formatDate(inc.date)}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{inc.source}</td>
                <td className="px-4 py-3 text-xs">{inc.type}</td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-600">{formatINR(inc.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderBudgets = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {budgets.map((b) => {
        const spent = expenses.filter((e) => e.category === b.category).reduce((s, e) => s + Number(e.amount), 0);
        const pct = Math.min(100, Math.round((spent / b.planned) * 100));
        return (
          <div key={b.category} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-900">{b.category}</span>
              <span className="text-xs font-medium text-slate-500">
                {formatINR(spent)} / {formatINR(b.planned)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${pct > 90 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="text-xs text-slate-500 flex justify-between">
              <span>{pct}% used</span>
              <span>Remaining: {formatINR(Math.max(0, b.planned - spent))}</span>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderEmis = () => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2">
        <h3 className="font-semibold text-slate-900">Fixed Expenses &amp; EMIs</h3>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="text-emerald-600">Paid: {formatINR(paidEmi)}</span>
          <span className="text-amber-600">Total: {formatINR(totalEmi)}</span>
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {emis.map((em) => (
          <div key={em.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900">{em.name}</div>
              <div className="text-xs text-slate-500">{em.tenure}</div>
            </div>
            <div className="flex items-center gap-3">
              {em.editable ? (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500 font-medium">₹</span>
                  <input
                    type="number"
                    min="0"
                    value={em.amount}
                    onChange={(e) => handleUpdateEmiAmount(em.id, e.target.value)}
                    className="w-24 border border-slate-300 rounded-lg px-2 py-1 text-right text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    title="Edit amount sent home this month"
                  />
                </div>
              ) : (
                <span className="font-semibold text-slate-800">{formatINR(em.amount)}</span>
              )}
              <button
                onClick={() => toggleEmiStatus(em.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  em.status === 'Paid'
                    ? 'bg-emerald-100 text-emerald-700'
                    : em.status === 'Pending'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {em.status}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSavings = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {savingsGoals.map((g) => {
        const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
        return (
          <div key={g.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-900">{g.name}</span>
              <span className="text-emerald-600 font-bold text-sm">{formatINR(g.saved)}</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>{pct}% of {formatINR(g.target)}</span>
              <button
                onClick={() =>
                  setSavingsGoals((prev) =>
                    prev.map((item) => (item.id === g.id ? { ...item, saved: item.saved + 500 } : item))
                  )
                }
                className="text-emerald-600 font-semibold hover:underline"
              >
                + Add ₹500
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderReports = () => (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-900">Spending by Category</h3>
        <button
          onClick={handleExportCSV}
          className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={categoryTotals}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(val) => formatINR(val)} />
            <Bar dataKey="value" fill="#059669" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderAiAdvisor = () => (
    <div className="max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[520px]">
      <div className="p-4 border-b border-slate-200 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-emerald-600" />
        <h3 className="font-semibold text-slate-900">AI Finance Advisor</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {aiMessages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
              m.role === 'user'
                ? 'ml-auto bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-800'
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={handleAiSend} className="p-3 border-t border-slate-200 flex gap-2">
        <input
          type="text"
          value={aiInput}
          onChange={(e) => setAiInput(e.target.value)}
          placeholder="Ask: Where can I reduce spending?"
          className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" /> Send
        </button>
      </form>
    </div>
  );

  const handleTestSupabase = async () => {
    const cleanUrl = supabaseUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    const key = supabaseAnonKey.trim();
    if (!cleanUrl || !key) {
      setSupabaseStatus('error');
      setSupabaseError('Please enter both Project URL and Anon Key.');
      return;
    }
    setSupabaseUrl(cleanUrl);
    setSupabaseStatus('testing');
    setSupabaseError('');
    try {
      const headers = { apikey: key };
      if (key.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${key}`;
      }
      const res = await fetch(`${cleanUrl}/auth/v1/settings`, { headers });
      if (res.ok) {
        setSupabaseStatus('connected');
      } else {
        setSupabaseStatus('error');
        setSupabaseError(`Supabase responded with status ${res.status}. Double-check your Anon / Publishable Key.`);
      }
    } catch {
      setSupabaseStatus('error');
      setSupabaseError('Network error — check your Project URL.');
    }
  };

  const renderSettings = () => (
    <div className="space-y-6">
      {/* Supabase Connection */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-slate-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600" /> Supabase Database Connection
          </h4>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              supabaseStatus === 'connected'
                ? 'bg-emerald-100 text-emerald-700'
                : supabaseStatus === 'testing'
                ? 'bg-blue-100 text-blue-700'
                : supabaseStatus === 'error'
                ? 'bg-rose-100 text-rose-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {supabaseStatus === 'connected'
              ? 'Live Connected'
              : supabaseStatus === 'testing'
              ? 'Testing...'
              : supabaseStatus === 'error'
              ? 'Connection Failed'
              : 'Local Mode'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="https://your-project.supabase.co"
            value={supabaseUrl}
            onChange={(e) => setSupabaseUrl(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="VITE_SUPABASE_ANON_KEY"
            value={supabaseAnonKey}
            onChange={(e) => setSupabaseAnonKey(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        {supabaseError && (
          <p className="text-xs font-medium text-rose-600">{supabaseError}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleTestSupabase}
            disabled={supabaseStatus === 'testing'}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl"
          >
            {supabaseStatus === 'testing' ? 'Testing...' : 'Test & Connect Supabase'}
          </button>
          <button
            onClick={async () => {
              await copyTextSafely(SUPABASE_SQL_SCHEMA);
              setCopiedSql(true);
              setTimeout(() => setCopiedSql(false), 2000);
            }}
            className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5"
          >
            {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedSql ? 'SQL Schema Copied!' : 'Copy SQL Schema (RLS)'}
          </button>
        </div>
      </div>

      {/* Migrated Salary Profiles */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h4 className="font-semibold text-slate-900 mb-4">Migrated Salary Profiles (Index Sheet)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {salaryProfiles.map((prof) => (
            <div
              key={prof.id}
              onClick={() => handleSwitchProfile(prof.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                activeProfileId === prof.id
                  ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h5 className="font-semibold text-slate-900 text-sm">{prof.name}</h5>
                  <p className="text-xs text-slate-500">{prof.period}</p>
                </div>
                <span className="font-bold text-emerald-700 text-sm">{formatINR(prof.salary)}</span>
              </div>
              <ul className="mt-3 space-y-1 text-xs text-slate-600 border-t border-slate-200/70 pt-2">
                {prof.items.map((it, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{it.label}</span>
                    <span className="font-medium text-slate-800">{formatINR(it.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Automated Email Reports (12:00 AM Daily, Weekly & Monthly) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-semibold text-slate-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-600" />
              Automated Email Summaries (12:00 AM IST)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically receive a graph &amp; expense table at midnight via Supabase Edge Function + pg_cron.
            </p>
          </div>
          <button
            onClick={() => setEmailPreviewOpen((v) => !v)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors w-fit"
          >
            {emailPreviewOpen ? 'Hide Email Preview' : 'Preview Midnight Email'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Recipient Email Address</label>
            <input
              type="email"
              value={emailConfig.recipient}
              onChange={(e) => setEmailConfig({ ...emailConfig, recipient: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-700">
            <label className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={emailConfig.dailyMidnight}
                onChange={(e) => setEmailConfig({ ...emailConfig, dailyMidnight: e.target.checked })}
                className="accent-emerald-600"
              />
              <Clock className="w-3.5 h-3.5 text-emerald-600" /> Daily (12 AM)
            </label>
            <label className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={emailConfig.weeklySummary}
                onChange={(e) => setEmailConfig({ ...emailConfig, weeklySummary: e.target.checked })}
                className="accent-emerald-600"
              />
              Weekly
            </label>
            <label className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={emailConfig.monthlySummary}
                onChange={(e) => setEmailConfig({ ...emailConfig, monthlySummary: e.target.checked })}
                className="accent-emerald-600"
              />
              Monthly
            </label>
          </div>
        </div>

        {emailPreviewOpen && (
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 space-y-3">
            <div className="text-xs text-slate-500 border-b border-slate-200 pb-2">
              <strong>To:</strong> {emailConfig.recipient} &nbsp;|&nbsp; <strong>Subject:</strong> My Finance Daily Summary – {formatDate('2026-12-18')} ({formatINR(totalExpenses)})
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Income</div>
                <div className="font-bold text-emerald-600 text-sm">{formatINR(totalIncome)}</div>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Spent</div>
                <div className="font-bold text-rose-600 text-sm">{formatINR(totalExpenses)}</div>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Remaining</div>
                <div className="font-bold text-blue-600 text-sm">{formatINR(remainingBalance)}</div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <div className="text-xs font-semibold text-slate-700 mb-2">Category Breakdown (Email Graph)</div>
              <div className="space-y-1.5">
                {categoryTotals.map((c) => {
                  const pct = totalExpenses > 0 ? Math.round((c.value / totalExpenses) * 100) : 0;
                  return (
                    <div key={c.name} className="text-xs flex items-center gap-2">
                      <span className="w-24 text-slate-600 truncate">{c.name}</span>
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-20 text-right font-medium text-slate-800">{formatINR(c.value)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-500">Schedule with Supabase <code>pg_cron</code> (18:30 UTC = 12:00 AM IST):</span>
          <button
            onClick={async () => {
              const cronSql = `-- Enable pg_cron in Supabase Dashboard -> Database -> Extensions
select cron.schedule(
  'daily-expense-email-ist',
  '30 18 * * *', -- 12:00 AM IST every day
  $$ select net.http_post(url := 'https://YOUR_PROJECT.supabase.co/functions/v1/send-expense-summary', headers := '{"Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb); $$
);`;
              await copyTextSafely(cronSql);
              setCopiedCron(true);
              setTimeout(() => setCopiedCron(false), 2000);
            }}
            className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-xl flex items-center gap-1.5"
          >
            {copiedCron ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedCron ? 'Copied pg_cron SQL!' : 'Copy pg_cron SQL'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'add-expense': return renderAddExpense();
      case 'transactions': return renderTransactions();
      case 'income': return renderIncome();
      case 'budgets': return renderBudgets();
      case 'emis': return renderEmis();
      case 'savings': return renderSavings();
      case 'reports': return renderReports();
      case 'ai-advisor': return renderAiAdvisor();
      case 'settings': return renderSettings();
      default: return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 transform transition-transform lg:translate-x-0 lg:static flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-base tracking-tight text-white">My Finance</h1>
            <p className="text-[11px] text-emerald-400">Personal Expense Manager</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-semibold text-slate-900 truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              title="Select Month to View Data"
            />

            <select
              value={activeProfileId}
              onChange={(e) => handleSwitchProfile(e.target.value)}
              className="text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              title="Switch Active Salary Profile"
            >
              <option value="prof-a">Profile A: ₹35,000</option>
              <option value="prof-b">Profile B: ₹53,300</option>
            </select>

            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
              <Calendar className="w-3.5 h-3.5" /> 18 Dec 2026 &bull; INR (₹)
            </span>

            {currentUser ? (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full transition-colors"
              >
                <UserCircle className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline max-w-[100px] truncate">{currentUser.name}</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('login');
                  setAuthModalOpen(true);
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-full transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" /> Login
              </button>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      {/* Multi-User Login / Signup Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">
                {currentUser ? 'Account & Switch User' : authMode === 'login' ? 'Sign In' : 'Create Account'}
              </h3>
              <button onClick={() => setAuthModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {currentUser && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
                <div className="text-xs">
                  <div className="font-semibold text-emerald-900">{currentUser.name}</div>
                  <div className="text-emerald-700">{currentUser.email}</div>
                </div>
                <button
                  onClick={() => setCurrentUser(null)}
                  className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              )}
              <input
                type="email"
                required
                placeholder="Email Address"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold"
              >
                {authMode === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            </form>

            <div className="text-center text-xs text-slate-500">
              {authMode === 'login' ? (
                <>
                  New user?{' '}
                  <button onClick={() => setAuthMode('signup')} className="text-emerald-600 font-semibold hover:underline">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button onClick={() => setAuthMode('login')} className="text-emerald-600 font-semibold hover:underline">
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
