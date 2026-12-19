import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  ListOrdered,
  TrendingUp,
  PiggyBank,
  CreditCard,
  BarChart3,
  Settings,
  Bot,
  Menu,
  X,
  IndianRupee,
  Calendar,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  User,
  LogOut,
  Database,
  Mail,
  Copy,
  Check,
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
  CartesianGrid
} from 'recharts';

const PAYMENT_METHODS = ['UPI', 'Cash', 'Credit Card', 'Debit Card', 'Net Banking'];

const CATEGORY_MAP = {
  Travel: ['Auto', 'Bus/Cab/Bike', 'Metro/Train'],
  Food: ['Breakfast', 'Lunch', 'Dinner'],
  Shopping: ['Fashions Expense'],
  Miscellaneous: ['Others']
};

const CATEGORY_COLORS = {
  Travel: '#3b82f6',
  Food: '#10b981',
  Shopping: '#f59e0b',
  Miscellaneous: '#8b5cf6'
};

const SALARY_PROFILES = [
  {
    id: 'profile_custom',
    name: 'Fresh Start: ₹0 (New User)',
    period: 'Custom / Empty',
    salary: 0,
    sendToHome: 0,
    foodBudget: 0,
    miscBudget: 0
  },
  {
    id: 'profile_a',
    name: 'Profile A: ₹35,000',
    period: 'Up to Dec 2026',
    salary: 35000,
    sendToHome: 17000,
    foodBudget: 6000,
    miscBudget: 1000
  },
  {
    id: 'profile_b',
    name: 'Profile B: ₹53,300',
    period: 'From Jan 2027',
    salary: 53300,
    sendToHome: 20000,
    foodBudget: 7500,
    miscBudget: 1000
  }
];

const INITIAL_EXPENSES = [
  { id: 'e1', date: '2026-12-18', name: 'Auto to Office', category: 'Travel', subcategory: 'Auto', amount: 50, method: 'UPI', remarks: 'Morning commute' },
  { id: 'e2', date: '2026-12-18', name: 'Coffee', category: 'Food', subcategory: 'Breakfast', amount: 20, method: 'UPI', remarks: '' },
  { id: 'e3', date: '2026-12-18', name: 'Lunch Thali', category: 'Food', subcategory: 'Lunch', amount: 58, method: 'UPI', remarks: 'Office canteen' },
  { id: 'e4', date: '2026-12-18', name: 'Dinner', category: 'Food', subcategory: 'Dinner', amount: 100, method: 'Cash', remarks: '' },
  { id: 'e5', date: '2026-12-18', name: 'T-Shirt', category: 'Shopping', subcategory: 'Fashions Expense', amount: 500, method: 'Credit Card', remarks: 'Weekend shopping' }
];

const INITIAL_INCOMES = [
  { id: 'i1', date: '2026-12-01', source: 'Monthly Salary (Profile A)', amount: 35000, type: 'Salary', method: 'Net Banking', remarks: 'Dec 2026 salary' }
];

const INITIAL_BUDGETS = [
  { category: 'Travel', planned: 2500 },
  { category: 'Food', planned: 6000 },
  { category: 'Shopping', planned: 2000 },
  { category: 'Miscellaneous', planned: 1000 }
];

const INITIAL_EMIS = [
  { id: 'home', name: 'Send to Home', amount: 17000, dueDay: 5, endPeriod: 'Every month (Flexible)', status: 'Pending', flexible: true },
  { id: 'm1', name: 'Card EMI', amount: 3802, dueDay: 10, endPeriod: 'Monthly', status: 'Pending' },
  { id: 'm2', name: 'Card EMI (Short)', amount: 1111, dueDay: 12, endPeriod: 'Up to March', status: 'Pending' },
  { id: 'm3', name: 'Bike EMI', amount: 8000, dueDay: 15, endPeriod: 'From February', status: 'Upcoming' },
  { id: 'm4', name: 'Card EMI (Large)', amount: 6000, dueDay: 18, endPeriod: 'Up to March', status: 'Pending' },
  { id: 'm5', name: 'Kiran EMI', amount: 4000, dueDay: 20, endPeriod: 'Up to September', status: 'Pending' }
];

const INITIAL_SAVINGS = [
  { id: 's1', name: 'Emergency Fund', target: 50000, current: 12000 },
  { id: 's2', name: 'Personal Savings', target: 25000, current: 5000 }
];

const SQL_SCHEMA = `-- Run this in Supabase Dashboard > SQL Editor
create extension if not exists "pgcrypto";

create table if not exists public.expense_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  tx_date date not null,
  description text not null,
  category text not null,
  subcategory text,
  amount numeric(12,2) not null check (amount >= 0),
  method text not null default 'UPI',
  remarks text default '',
  created_at timestamptz default now()
);

create table if not exists public.income_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  date date not null,
  source text not null,
  amount numeric(12,2) not null check (amount >= 0),
  type text not null default 'Salary',
  method text not null default 'Net Banking',
  remarks text default '',
  created_at timestamptz default now()
);

create table if not exists public.emi_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  amount numeric(12,2) not null check (amount >= 0),
  due_day int not null default 5,
  end_period text default 'Monthly',
  status text not null default 'Pending',
  flexible boolean default false,
  created_at timestamptz default now()
);

alter table public.expense_transactions enable row level security;
alter table public.income_transactions enable row level security;
alter table public.emi_records enable row level security;

create policy "Users manage own expenses" on public.expense_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own incomes" on public.income_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own emis" on public.emi_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`;

const formatINR = (val) =>
  '₹' + Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

const copyTextSafely = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    document.execCommand('copy');
  } catch {
    // Ignore
  }
  document.body.removeChild(textarea);
  return true;
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [activeProfileId, setActiveProfileId] = useState('profile_a');
  const [customSalaryInput, setCustomSalaryInput] = useState('');

  const [expenses, setExpenses] = useState(() => {
    try {
      const saved = localStorage.getItem('mf_expenses');
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
    } catch {
      return INITIAL_EXPENSES;
    }
  });
  const [incomes, setIncomes] = useState(() => {
    try {
      const saved = localStorage.getItem('mf_incomes');
      return saved ? JSON.parse(saved) : INITIAL_INCOMES;
    } catch {
      return INITIAL_INCOMES;
    }
  });
  const [budgets, setBudgets] = useState(() => {
    try {
      const saved = localStorage.getItem('mf_budgets');
      return saved ? JSON.parse(saved) : INITIAL_BUDGETS;
    } catch {
      return INITIAL_BUDGETS;
    }
  });
  const [emis, setEmis] = useState(() => {
    try {
      const saved = localStorage.getItem('mf_emis');
      return saved ? JSON.parse(saved) : INITIAL_EMIS;
    } catch {
      return INITIAL_EMIS;
    }
  });
  const [savings] = useState(INITIAL_SAVINGS);

  // Forms
  const [newExpense, setNewExpense] = useState({
    date: '2026-12-18',
    name: '',
    category: 'Food',
    subcategory: 'Lunch',
    amount: '',
    method: 'UPI',
    remarks: ''
  });
  const [newIncome, setNewIncome] = useState({
    date: '2026-12-01',
    source: '',
    amount: '',
    type: 'Salary',
    method: 'Net Banking',
    remarks: ''
  });
  const [filterCategory, setFilterCategory] = useState('All');

  // AI Advisor
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { role: 'ai', text: 'Hi! I am your AI Finance Advisor. Ask me about your spending, savings plan, or remaining balance.' }
  ]);

  // Supabase Connection & Auth State
  const [supabaseUrl, setSupabaseUrl] = useState(
    () => (typeof window !== 'undefined' && (window.__VITE_SUPABASE_URL__ || localStorage.getItem('mf_supabase_url'))) || ''
  );
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(
    () => (typeof window !== 'undefined' && (window.__VITE_SUPABASE_ANON_KEY__ || localStorage.getItem('mf_supabase_key'))) || ''
  );
  const [supabaseStatus, setSupabaseStatus] = useState('disconnected');
  const [supabaseError, setSupabaseError] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [supabaseClient, setSupabaseClient] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  // Email summary preferences
  const [emailSettings, setEmailSettings] = useState({
    email: '',
    daily: true,
    weekly: true,
    monthly: true
  });

  // Persist locally
  useEffect(() => {
    try {
      localStorage.setItem('mf_expenses', JSON.stringify(expenses));
      localStorage.setItem('mf_incomes', JSON.stringify(incomes));
      localStorage.setItem('mf_budgets', JSON.stringify(budgets));
      localStorage.setItem('mf_emis', JSON.stringify(emis));
    } catch {
      // ignore storage errors
    }
  }, [expenses, incomes, budgets, emis]);

  // Zero-dependency Supabase REST & Auth client
  const getOrInitSupabase = useCallback((urlInput, keyInput) => {
    const cleanUrl = (urlInput || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    const key = (keyInput || '').trim();
    if (!cleanUrl || !key) return null;

    let accessToken = (typeof window !== 'undefined' && localStorage.getItem('mf_sb_token')) || null;
    const baseHeaders = () => {
      const h = { 'Content-Type': 'application/json', apikey: key };
      if (accessToken) h.Authorization = `Bearer ${accessToken}`;
      else if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`;
      return h;
    };

    const client = {
      auth: {
        async getSession() {
          const savedUser = typeof window !== 'undefined' ? localStorage.getItem('mf_sb_user') : null;
          if (!accessToken || !savedUser) return { data: { session: null } };
          try {
            return { data: { session: { access_token: accessToken, user: JSON.parse(savedUser) } } };
          } catch {
            return { data: { session: null } };
          }
        },
        async signUp({ email, password }) {
          const res = await fetch(`${cleanUrl}/auth/v1/signup`, {
            method: 'POST',
            headers: baseHeaders(),
            body: JSON.stringify({ email, password })
          });
          const data = await res.json();
          if (!res.ok) return { data: null, error: { message: data.msg || data.error_description || 'Sign up failed' } };
          if (data.access_token) {
            accessToken = data.access_token;
            localStorage.setItem('mf_sb_token', data.access_token);
          }
          const user = data.user || data;
          if (user?.id) localStorage.setItem('mf_sb_user', JSON.stringify(user));
          return { data: { user }, error: null };
        },
        async signInWithPassword({ email, password }) {
          const res = await fetch(`${cleanUrl}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: baseHeaders(),
            body: JSON.stringify({ email, password })
          });
          const data = await res.json();
          if (!res.ok) return { data: null, error: { message: data.error_description || data.msg || 'Invalid login credentials' } };
          accessToken = data.access_token;
          localStorage.setItem('mf_sb_token', data.access_token);
          localStorage.setItem('mf_sb_user', JSON.stringify(data.user));
          return { data: { user: data.user }, error: null };
        },
        async signOut() {
          accessToken = null;
          localStorage.removeItem('mf_sb_token');
          localStorage.removeItem('mf_sb_user');
          return { error: null };
        }
      },
      from(table) {
        return {
          select() {
            const filters = [];
            const query = {
              eq(col, val) {
                filters.push(`${col}=eq.${encodeURIComponent(val)}`);
                return query;
              },
              order(col, opts) {
                filters.push(`order=${col}.${opts?.ascending === false ? 'desc' : 'asc'}`);
                return query;
              },
              async then(resolve, reject) {
                try {
                  const qs = filters.length ? `?select=*&${filters.join('&')}` : '?select=*';
                  const res = await fetch(`${cleanUrl}/rest/v1/${table}${qs}`, { headers: baseHeaders() });
                  const data = await res.json();
                  resolve({ data: res.ok ? data : null, error: res.ok ? null : data });
                } catch (err) {
                  reject ? reject(err) : resolve({ data: null, error: err });
                }
              }
            };
            return query;
          },
          insert(payload) {
            return {
              select() {
                return {
                  async single() {
                    const res = await fetch(`${cleanUrl}/rest/v1/${table}`, {
                      method: 'POST',
                      headers: { ...baseHeaders(), Prefer: 'return=representation' },
                      body: JSON.stringify(payload)
                    });
                    const data = await res.json();
                    return { data: res.ok && Array.isArray(data) ? data[0] : null, error: res.ok ? null : data };
                  }
                };
              }
            };
          },
          update(payload) {
            const filters = [];
            const query = {
              eq(col, val) {
                filters.push(`${col}=eq.${encodeURIComponent(val)}`);
                return query;
              },
              async then(resolve) {
                const qs = filters.length ? `?${filters.join('&')}` : '';
                const res = await fetch(`${cleanUrl}/rest/v1/${table}${qs}`, {
                  method: 'PATCH',
                  headers: baseHeaders(),
                  body: JSON.stringify(payload)
                });
                resolve({ error: res.ok ? null : await res.text() });
              }
            };
            return query;
          },
          delete() {
            const filters = [];
            const query = {
              eq(col, val) {
                filters.push(`${col}=eq.${encodeURIComponent(val)}`);
                return query;
              },
              async then(resolve) {
                const qs = filters.length ? `?${filters.join('&')}` : '';
                const res = await fetch(`${cleanUrl}/rest/v1/${table}${qs}`, {
                  method: 'DELETE',
                  headers: baseHeaders()
                });
                resolve({ error: res.ok ? null : await res.text() });
              }
            };
            return query;
          }
        };
      }
    };

    try {
      localStorage.setItem('mf_supabase_url', cleanUrl);
      localStorage.setItem('mf_supabase_key', key);
    } catch {
      // ignore storage errors
    }
    setSupabaseClient(client);
    return client;
  }, []);

  const loadCloudData = useCallback(async (client, user) => {
    if (!client || !user?.id) return;
    setIsLoadingCloud(true);
    try {
      const [expRes, incRes, emiRes] = await Promise.all([
        client.from('expense_transactions').select().eq('user_id', user.id).order('tx_date', { ascending: false }),
        client.from('income_transactions').select().eq('user_id', user.id).order('date', { ascending: false }),
        client.from('emi_records').select().eq('user_id', user.id)
      ]);
      if (Array.isArray(expRes.data) && expRes.data.length) {
        setExpenses(
          expRes.data.map((row) => ({
            ...row,
            date: row.tx_date || row.date,
            name: row.description || row.name,
            method: row.payment_method || row.method || 'UPI'
          }))
        );
      }
      if (Array.isArray(incRes.data) && incRes.data.length) setIncomes(incRes.data);
      if (Array.isArray(emiRes.data) && emiRes.data.length) setEmis(emiRes.data);
      setSyncMessage('Synced with Supabase');
    } catch {
      setSyncMessage('Could not load cloud data');
    } finally {
      setIsLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    if (supabaseUrl && supabaseAnonKey) {
      const client = getOrInitSupabase(supabaseUrl, supabaseAnonKey);
      client?.auth.getSession().then(({ data }) => {
        if (data?.session?.user) {
          setAuthUser(data.session.user);
          setSupabaseStatus('connected');
          loadCloudData(client, data.session.user);
        }
      });
    }
  }, [supabaseUrl, supabaseAnonKey, getOrInitSupabase, loadCloudData]);

  const handleTestSupabase = async () => {
    const cleanUrl = (supabaseUrl || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    const key = (supabaseAnonKey || '').trim();
    if (!cleanUrl || !key) {
      setSupabaseStatus('error');
      setSupabaseError('Please enter both Supabase URL and Anon Key.');
      return;
    }
    setSupabaseStatus('testing');
    setSupabaseError('');
    try {
      const headers = { apikey: key };
      if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
      const res = await fetch(`${cleanUrl}/auth/v1/settings`, { headers });
      if (!res.ok) {
        setSupabaseStatus('error');
        setSupabaseError(`Supabase responded with status ${res.status}. Check your URL and Anon Key.`);
        return;
      }
      setSupabaseUrl(cleanUrl);
      setSupabaseStatus('connected');
      const client = getOrInitSupabase(cleanUrl, key);
      if (authUser) loadCloudData(client, authUser);
    } catch {
      setSupabaseStatus('error');
      setSupabaseError('Network error while connecting to Supabase.');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const client = supabaseClient || getOrInitSupabase(supabaseUrl, supabaseAnonKey);
    if (!client) {
      setAuthError('Connect Supabase in Settings first to use cloud accounts.');
      return;
    }
    const { data, error } =
      authMode === 'login'
        ? await client.auth.signInWithPassword(authForm)
        : await client.auth.signUp(authForm);
    if (error) {
      setAuthError(error.message);
      return;
    }
    if (data?.user) {
      setAuthUser(data.user);
      setAuthModalOpen(false);
      setAuthForm({ email: '', password: '' });
      loadCloudData(client, data.user);
    }
  };

  const handleLogout = async () => {
    if (supabaseClient) await supabaseClient.auth.signOut();
    setAuthUser(null);
  };

  // Switch Salary Profile
  const handleSwitchProfile = (profileId) => {
    setActiveProfileId(profileId);
    const profile = SALARY_PROFILES.find((p) => p.id === profileId);
    if (!profile) return;

    if (profileId === 'profile_custom') {
      setExpenses([]);
      setIncomes([]);
      setBudgets([
        { category: 'Travel', planned: 0 },
        { category: 'Food', planned: 0 },
        { category: 'Shopping', planned: 0 },
        { category: 'Miscellaneous', planned: 0 }
      ]);
      setEmis([
        { id: 'home', name: 'Send to Home', amount: 0, dueDay: 5, endPeriod: 'Every month (Flexible)', status: 'Pending', flexible: true }
      ]);
      setSyncMessage('Started fresh with ₹0! Add your own income, expenses, and EMIs.');
      return;
    }

    if (profileId === 'profile_b') {
      setSelectedMonth('2027-01');
      setExpenses([]);
      setIncomes([
        {
          id: `i-${Date.now()}`,
          date: '2027-01-01',
          source: 'Monthly Salary (Profile B)',
          amount: profile.salary,
          type: 'Salary',
          method: 'Net Banking',
          remarks: 'New salary structure'
        }
      ]);
      setBudgets([
        { category: 'Travel', planned: 2500 },
        { category: 'Food', planned: profile.foodBudget },
        { category: 'Shopping', planned: 2000 },
        { category: 'Miscellaneous', planned: profile.miscBudget }
      ]);
      setEmis((prev) =>
        prev.map((emi) =>
          emi.id === 'home'
            ? { ...emi, amount: profile.sendToHome, status: 'Pending' }
            : { ...emi, status: emi.name.includes('Bike') ? 'Upcoming' : 'Pending' }
        )
      );
    } else {
      setSelectedMonth('2026-12');
      setExpenses(INITIAL_EXPENSES);
      setIncomes(INITIAL_INCOMES);
      setBudgets(INITIAL_BUDGETS);
      setEmis(INITIAL_EMIS);
    }
  };

  // Flexible custom monthly salary setter for any user
  const handleApplyCustomSalary = async (e) => {
    e.preventDefault();
    const val = Number(customSalaryInput);
    if (isNaN(val) || val < 0) return;
    const entry = {
      id: `inc-sal-${Date.now()}`,
      date: `${selectedMonth}-01`,
      source: 'Monthly Salary (Custom)',
      amount: val,
      type: 'Salary',
      method: 'Net Banking',
      remarks: 'Set via Custom Salary'
    };
    setIncomes((prev) => [entry, ...prev.filter((i) => i.date !== `${selectedMonth}-01` || !i.source.includes('Monthly Salary'))]);
    if (supabaseClient && authUser?.id) {
      const { id, ...dbPayload } = entry;
      await supabaseClient.from('income_transactions').insert({ ...dbPayload, user_id: authUser.id }).select().single();
    }
    setCustomSalaryInput('');
    setSyncMessage(`Monthly salary set to ${formatINR(val)}!`);
  };

  // Filtered data by month
  const monthExpenses = useMemo(
    () => expenses.filter((e) => (e.date || '').startsWith(selectedMonth)),
    [expenses, selectedMonth]
  );
  const monthIncomes = useMemo(
    () => incomes.filter((i) => (i.date || '').startsWith(selectedMonth)),
    [incomes, selectedMonth]
  );

  // Totals
  const totalIncome = useMemo(() => monthIncomes.reduce((s, i) => s + Number(i.amount || 0), 0), [monthIncomes]);
  const totalExpenses = useMemo(() => monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0), [monthExpenses]);
  const totalEmi = useMemo(() => emis.reduce((s, e) => s + Number(e.amount || 0), 0), [emis]);
  const paidEmi = useMemo(
    () => emis.filter((e) => e.status === 'Paid').reduce((s, e) => s + Number(e.amount || 0), 0),
    [emis]
  );
  const remainingBalance = totalIncome - totalExpenses - paidEmi;

  // Chart Data
  const categoryData = useMemo(() => {
    const map = {};
    monthExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [monthExpenses]);

  const dailyTrendData = useMemo(() => {
    const map = {};
    monthExpenses.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date: date.slice(5), total }));
  }, [monthExpenses]);

  // CRUD Handlers
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.name || !newExpense.amount) return;
    const entry = {
      id: `exp-${Date.now()}`,
      ...newExpense,
      amount: Number(newExpense.amount)
    };
    setExpenses((prev) => [entry, ...prev]);
    if (supabaseClient && authUser?.id) {
      const dbPayload = {
        user_id: authUser.id,
        tx_date: entry.date,
        description: entry.name,
        category: entry.category,
        subcategory: entry.subcategory,
        amount: entry.amount,
        method: entry.method,
        payment_method: entry.method,
        remarks: entry.remarks || ''
      };
      const { data, error } = await supabaseClient
        .from('expense_transactions')
        .insert(dbPayload)
        .select()
        .single();
      if (error) {
        setSyncMessage(`Save failed: ${error.message || JSON.stringify(error)}`);
      } else if (data?.id) {
        setExpenses((prev) =>
          prev.map((item) => (item.id === entry.id ? { ...item, id: data.id } : item))
        );
        setSyncMessage('Expense saved to Supabase!');
      }
    }
    setNewExpense({ ...newExpense, name: '', amount: '', remarks: '' });
    setActiveTab('transactions');
  };

  const handleDeleteExpense = async (id) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    if (supabaseClient && authUser?.id) {
      await supabaseClient.from('expense_transactions').delete().eq('id', id);
    }
  };

  const handleAddIncome = async (e) => {
    e.preventDefault();
    if (!newIncome.source || !newIncome.amount) return;
    const entry = {
      id: `inc-${Date.now()}`,
      ...newIncome,
      amount: Number(newIncome.amount)
    };
    setIncomes((prev) => [entry, ...prev]);
    if (supabaseClient && authUser?.id) {
      const { id, ...dbPayload } = entry;
      await supabaseClient.from('income_transactions').insert({ ...dbPayload, user_id: authUser.id }).select().single();
    }
    setNewIncome({ ...newIncome, source: '', amount: '', remarks: '' });
  };

  const toggleEmiStatus = async (id) => {
    let nextStatus = 'Paid';
    setEmis((prev) =>
      prev.map((emi) => {
        if (emi.id !== id) return emi;
        nextStatus = emi.status === 'Pending' ? 'Paid' : emi.status === 'Paid' ? 'Upcoming' : 'Pending';
        return { ...emi, status: nextStatus };
      })
    );
    if (supabaseClient && authUser?.id) {
      await supabaseClient.from('emi_records').update({ status: nextStatus }).eq('id', id);
    }
  };

  const handleUpdateEmiAmount = async (id, amount) => {
    const val = Math.max(0, Number(amount) || 0);
    setEmis((prev) => prev.map((emi) => (emi.id === id ? { ...emi, amount: val } : emi)));
    if (supabaseClient && authUser?.id) {
      await supabaseClient.from('emi_records').update({ amount: val }).eq('id', id);
    }
  };

  const handleExportCSV = () => {
    const header = ['Date', 'Name', 'Category', 'Subcategory', 'Amount', 'Payment Method', 'Remarks'];
    const rows = monthExpenses.map((e) => [e.date, e.name, e.category, e.subcategory, e.amount, e.method, e.remarks || '']);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-finance-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleChatSend = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    const reply = `For ${selectedMonth}: Income is ${formatINR(totalIncome)}, Daily Expenses are ${formatINR(
      totalExpenses
    )}, Paid EMIs are ${formatINR(paidEmi)}, and your Remaining Balance is ${formatINR(remainingBalance)}.`;
    setChatMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'ai', text: reply }]);
    setChatInput('');
  };

  const navItems = [
    { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
    { id: 'add-expense', label: 'Add Expense', icon: PlusCircle },
    { id: 'transactions', label: 'Daily Transactions', icon: ListOrdered },
    { id: 'income', label: 'Income Management', icon: TrendingUp },
    { id: 'emis', label: 'Fixed & EMIs', icon: CreditCard },
    { id: 'savings', label: 'Savings Tracker', icon: PiggyBank },
    { id: 'reports', label: 'Reports & Export', icon: BarChart3 },
    { id: 'ai', label: 'AI Finance Advisor', icon: Bot },
    { id: 'settings', label: 'Settings & Supabase', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 border-r border-slate-800 transform transition-transform lg:translate-x-0 lg:static flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg text-white flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-400" /> My Finance
            </h1>
            <p className="text-xs text-emerald-400">Personal Expense Manager</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded hover:bg-slate-800 text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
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
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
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
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-bold text-base sm:text-lg text-slate-900">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-sm shadow-sm">
              <Calendar className="w-4 h-4 text-slate-500" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent outline-none text-sm font-medium text-slate-700"
              />
            </div>
            <select
              value={activeProfileId}
              onChange={(e) => handleSwitchProfile(e.target.value)}
              className="bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-xl px-3 py-1.5 text-sm font-semibold outline-none shadow-sm"
            >
              {SALARY_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <div className="hidden md:flex items-center gap-1.5 bg-slate-100 text-slate-600 px-3 py-1.5 rounded-xl text-xs font-medium">
              <Calendar className="w-3.5 h-3.5" /> 18 Dec 2026 • INR (₹)
            </div>
            <button
              onClick={() => (authUser ? handleLogout() : setAuthModalOpen(true))}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 shadow-sm"
            >
              {authUser ? <LogOut className="w-4 h-4" /> : <User className="w-4 h-4" />}
              <span className="hidden sm:inline">{authUser ? authUser.email?.split('@')[0] : 'Login'}</span>
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Monthly Income</p>
                  <p className="text-2xl font-bold text-emerald-600 mt-1">{formatINR(totalIncome)}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Daily Expenses</p>
                  <p className="text-2xl font-bold text-rose-600 mt-1">{formatINR(totalExpenses)}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Remaining Balance</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">{formatINR(remainingBalance)}</p>
                  <p className="text-xs text-slate-400 mt-1">Paid EMIs deducted: {formatINR(paidEmi)}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Total EMI Commitments</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">{formatINR(totalEmi)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                  <h3 className="font-bold text-slate-900 mb-4">Category-wise Expenses</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={85} label>
                          {categoryData.map((entry) => (
                            <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#64748b'} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatINR(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                  <h3 className="font-bold text-slate-900 mb-4">Daily Expense Trend</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dailyTrendData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip formatter={(v) => formatINR(v)} />
                        <Line type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'add-expense' && (
            <form onSubmit={handleAddExpense} className="bg-white p-6 rounded-xl border border-slate-200 max-w-xl space-y-4">
              <h3 className="font-semibold text-lg">Add Daily Expense</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-600">Date</label>
                  <input
                    type="date"
                    value={newExpense.date}
                    onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                    className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Expense Name</label>
                <input
                  type="text"
                  value={newExpense.name}
                  onChange={(e) => setNewExpense({ ...newExpense, name: e.target.value })}
                  className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                  placeholder="e.g. Auto, Coffee, Lunch"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-600">Category</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setNewExpense({ ...newExpense, category: cat, subcategory: CATEGORY_MAP[cat][0] });
                    }}
                    className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                  >
                    {Object.keys(CATEGORY_MAP).map((cat) => (
                      <option key={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Subcategory</label>
                  <select
                    value={newExpense.subcategory}
                    onChange={(e) => setNewExpense({ ...newExpense, subcategory: e.target.value })}
                    className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                  >
                    {CATEGORY_MAP[newExpense.category].map((sub) => (
                      <option key={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Payment Method</label>
                <select
                  value={newExpense.method}
                  onChange={(e) => setNewExpense({ ...newExpense, method: e.target.value })}
                  className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Remarks</label>
                <input
                  type="text"
                  value={newExpense.remarks}
                  onChange={(e) => setNewExpense({ ...newExpense, remarks: e.target.value })}
                  className="w-full mt-1 border rounded-lg px-3 py-2 text-sm"
                  placeholder="Optional notes"
                />
              </div>
              <button type="submit" className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700">
                Save Expense
              </button>
            </form>
          )}

          {activeTab === 'transactions' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {syncMessage && (
                <div
                  className={`px-4 py-2 text-xs font-medium border-b ${
                    syncMessage.toLowerCase().includes('fail') || syncMessage.toLowerCase().includes('could not')
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {syncMessage}
                </div>
              )}
              <div className="p-4 border-b flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">Daily Transactions ({monthExpenses.length})</h3>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="border rounded-lg px-2 py-1 text-xs"
                  >
                    <option>All</option>
                    {Object.keys(CATEGORY_MAP).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Method</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {monthExpenses
                      .filter((e) => filterCategory === 'All' || e.category === filterCategory)
                      .map((e) => (
                        <tr key={e.id} className="hover:bg-slate-50">
                          <td className="p-3 whitespace-nowrap">{e.date}</td>
                          <td className="p-3 font-medium">{e.name}</td>
                          <td className="p-3">{e.category}</td>
                          <td className="p-3">{e.method}</td>
                          <td className="p-3 text-right font-semibold text-rose-600">{formatINR(e.amount)}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleDeleteExpense(e.id)} className="text-slate-400 hover:text-rose-600">
                              <Trash2 className="w-4 h-4 mx-auto" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'income' && (
            <div className="space-y-6">
              {/* Flexible Custom Salary Bar for New / Any Users */}
              <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-emerald-900">Set Your Own Monthly Salary</h3>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    New user? Start fresh at ₹0 or enter your exact monthly salary for <strong>{selectedMonth}</strong>.
                  </p>
                </div>
                <form onSubmit={handleApplyCustomSalary} className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 45000"
                    value={customSalaryInput}
                    onChange={(e) => setCustomSalaryInput(e.target.value)}
                    className="w-36 bg-white border border-emerald-300 rounded-lg px-3 py-2 text-sm outline-none"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
                  >
                    Set Salary
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchProfile('profile_custom')}
                    className="bg-white border border-slate-300 text-slate-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-50"
                  >
                    Reset to ₹0
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form onSubmit={handleAddIncome} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                  <h3 className="font-semibold">Add Income</h3>
                  <input
                    type="date"
                    value={newIncome.date}
                    onChange={(e) => setNewIncome({ ...newIncome, date: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Source (e.g. Salary, Bonus)"
                    value={newIncome.source}
                    onChange={(e) => setNewIncome({ ...newIncome, source: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Amount (₹)"
                    value={newIncome.amount}
                    onChange={(e) => setNewIncome({ ...newIncome, amount: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                  <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium">
                    Add Income
                  </button>
                </form>
                <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                  <h3 className="font-semibold">Income Entries</h3>
                  {monthIncomes.length === 0 ? (
                    <p className="text-sm text-slate-400 py-4 text-center">No income entries yet for {selectedMonth}. Set your salary above or add one!</p>
                  ) : (
                    monthIncomes.map((inc) => (
                      <div key={inc.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg text-sm">
                        <div>
                          <p className="font-medium">{inc.source}</p>
                          <p className="text-xs text-slate-500">{inc.date}</p>
                        </div>
                        <p className="font-bold text-emerald-600">{formatINR(inc.amount)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'emis' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h3 className="font-semibold text-lg">Fixed Expenses & EMIs</h3>
                <p className="text-sm text-slate-600">
                  Paid: <span className="font-bold text-emerald-600">{formatINR(paidEmi)}</span> / Total:{' '}
                  <span className="font-bold">{formatINR(totalEmi)}</span>
                </p>
              </div>
              <div className="space-y-3">
                {emis.map((emi) => (
                  <div key={emi.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 border rounded-xl">
                    <div>
                      <p className="font-medium">{emi.name}</p>
                      <p className="text-xs text-slate-500">
                        Due day: {emi.dueDay} • {emi.endPeriod}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={emi.amount}
                        onChange={(e) => handleUpdateEmiAmount(emi.id, e.target.value)}
                        className="w-28 border rounded-lg px-2 py-1 text-sm text-right font-semibold"
                      />
                      <button
                        onClick={() => toggleEmiStatus(emi.id)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium ${
                          emi.status === 'Paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : emi.status === 'Upcoming'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {emi.status === 'Paid' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : emi.status === 'Upcoming' ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" />
                        )}
                        {emi.status}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'savings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savings.map((goal) => {
                const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
                return (
                  <div key={goal.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between">
                      <h4 className="font-semibold">{goal.name}</h4>
                      <span className="text-xs font-medium text-emerald-600">{pct}%</span>
                    </div>
                    <p className="text-sm text-slate-600">
                      {formatINR(goal.current)} / {formatINR(goal.target)}
                    </p>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lg">Monthly Summary ({selectedMonth})</h3>
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm"
                >
                  <Download className="w-4 h-4" /> Export CSV
                </button>
              </div>
              <p className="text-sm text-slate-600">
                Income: <strong>{formatINR(totalIncome)}</strong> • Expenses: <strong>{formatINR(totalExpenses)}</strong> •
                Paid EMIs: <strong>{formatINR(paidEmi)}</strong> • Remaining: <strong>{formatINR(remainingBalance)}</strong>
              </p>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="bg-white rounded-xl border border-slate-200 flex flex-col h-[500px]">
              <div className="p-4 border-b font-semibold flex items-center gap-2">
                <Bot className="w-5 h-5 text-emerald-600" /> AI Finance Advisor
              </div>
              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {chatMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl text-sm max-w-md ${
                      m.role === 'user' ? 'bg-emerald-600 text-white ml-auto' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <form onSubmit={handleChatSend} className="p-3 border-t flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about your spending or savings..."
                  className="flex-1 border rounded-lg px-3 py-2 text-sm"
                />
                <button type="submit" className="bg-emerald-600 text-white px-4 rounded-lg">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Database className="w-5 h-5 text-emerald-600" /> Supabase Database Connection
                  </h3>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      supabaseStatus === 'connected'
                        ? 'bg-emerald-100 text-emerald-700'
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
                      : 'Not Connected'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="https://your-project.supabase.co"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    className="border rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    placeholder="Anon / Publishable Key"
                    value={supabaseAnonKey}
                    onChange={(e) => setSupabaseAnonKey(e.target.value)}
                    className="border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                {supabaseError && <p className="text-xs text-rose-600">{supabaseError}</p>}
                {syncMessage && <p className="text-xs text-emerald-600">{syncMessage}{isLoadingCloud ? ' (loading...)' : ''}</p>}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleTestSupabase}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
                  >
                    Test & Connect Supabase
                  </button>
                  <button
                    onClick={async () => {
                      await copyTextSafely(SQL_SCHEMA);
                      setCopiedSql(true);
                      setTimeout(() => setCopiedSql(false), 2000);
                    }}
                    className="flex items-center gap-1.5 border px-4 py-2 rounded-lg text-sm hover:bg-slate-50"
                  >
                    {copiedSql ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    {copiedSql ? 'Copied SQL!' : 'Copy SQL Schema (RLS)'}
                  </button>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Mail className="w-5 h-5 text-emerald-600" /> 12:00 AM IST Email Summaries
                </h3>
                <input
                  type="email"
                  placeholder="your-email@example.com"
                  value={emailSettings.email}
                  onChange={(e) => setEmailSettings({ ...emailSettings, email: e.target.value })}
                  className="w-full max-w-md border rounded-lg px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={emailSettings.daily}
                      onChange={(e) => setEmailSettings({ ...emailSettings, daily: e.target.checked })}
                    />
                    Daily (12:00 AM IST)
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={emailSettings.weekly}
                      onChange={(e) => setEmailSettings({ ...emailSettings, weekly: e.target.checked })}
                    />
                    Weekly
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={emailSettings.monthly}
                      onChange={(e) => setEmailSettings({ ...emailSettings, monthly: e.target.checked })}
                    />
                    Monthly
                  </label>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleAuthSubmit} className="bg-white rounded-xl p-6 w-full max-w-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg">{authMode === 'login' ? 'Sign In' : 'Create Account'}</h3>
              <button type="button" onClick={() => setAuthModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <input
              type="email"
              placeholder="Email"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              required
            />
            {authError && <p className="text-xs text-rose-600">{authError}</p>}
            <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded-lg font-medium text-sm">
              {authMode === 'login' ? 'Login' : 'Sign Up'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              className="w-full text-xs text-emerald-700 hover:underline"
            >
              {authMode === 'login' ? 'Need an account? Sign Up' : 'Already have an account? Login'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
