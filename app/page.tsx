'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Receipt, 
  Percent, 
  RotateCcw, 
  DollarSign, 
  ChevronRight,
  PieChart as PieChartIcon,
  Plus,
  Trash2,
  Dice5,
  Share2,
  Check,
  Coins,
  LayoutGrid,
  List,
  Info,
  History,
  BarChart3,
  Calendar,
  ArrowLeft,
  TrendingUp,
  User,
  Sun,
  Moon,
  Banknote
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { cn } from '@/lib/utils';

interface HistoryItem {
  id: string;
  date: string;
  total: number;
  peopleCount: number;
  mode: 'equal' | 'itemized';
  items?: { name: string; price: number }[];
  breakdown: { name: string; total: number }[];
}

const FloatingMoney = () => {
  const [elements, setElements] = useState<{ id: number; x: number; y: number; size: number; duration: number; delay: number; type: 'coin' | 'bill' }[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const newElements = Array.from({ length: 15 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * (40 - 20) + 20,
        duration: Math.random() * (20 - 10) + 10,
        delay: Math.random() * 5,
        type: Math.random() > 0.5 ? 'coin' : 'bill' as 'coin' | 'bill'
      }));
      setElements(newElements);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 opacity-10 dark:opacity-5">
      {elements.map((el) => (
        <motion.div
          key={el.id}
          className="absolute text-primary"
          initial={{ 
            x: `${el.x}vw`, 
            y: '110vh', 
            rotate: 0,
            opacity: 0 
          }}
          animate={{ 
            y: '-10vh',
            rotate: 360,
            opacity: [0, 1, 1, 0]
          }}
          transition={{ 
            duration: el.duration, 
            repeat: Infinity, 
            delay: el.delay,
            ease: "linear"
          }}
          style={{ width: el.size, height: el.size }}
        >
          {el.type === 'coin' ? (
            <Coins size={el.size} />
          ) : (
            <Banknote size={el.size} />
          )}
        </motion.div>
      ))}
    </div>
  );
};

export default function SplitPage() {
  const [mode, setMode] = useState<'equal' | 'itemized'>('equal');
  const [bill, setBill] = useState<string>('');
  const [people, setPeople] = useState<string>('1');
  const [tip, setTip] = useState<number>(15);
  const [customTip, setCustomTip] = useState<string>('');
  const [isCustom, setIsCustom] = useState(false);
  const [rounding, setRounding] = useState<number>(0);
  const [randomPayer, setRandomPayer] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [personNames, setPersonNames] = useState<string[]>(['Person 1']);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
      const savedTheme = localStorage.getItem('kanya_kanya_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
      } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setTheme('dark');
      }

      const savedHistory = localStorage.getItem('kanya_kanya_history');
      if (savedHistory) {
        try {
          setHistory(JSON.parse(savedHistory));
        } catch (e) {
          console.error('Failed to parse history', e);
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem('kanya_kanya_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme, mounted]);

  // Save history to localStorage
  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem('kanya_kanya_history', JSON.stringify(history));
  }, [history, mounted]);

  // Itemized State
  const [items, setItems] = useState<{ id: string; name: string; price: string; personIndices: number[] | 'all' }[]>([]);

  const handlePeopleChange = (val: string) => {
    setPeople(val);
    const num = Math.max(1, parseInt(val) || 1);
    setPersonNames(prev => {
      const newNames = [...prev];
      if (newNames.length < num) {
        for (let i = newNames.length; i < num; i++) {
          newNames.push(`Person ${i + 1}`);
        }
      } else if (newNames.length > num) {
        return newNames.slice(0, num);
      }
      return newNames;
    });

    // Fix: Update items to remove indices that no longer exist
    setItems(prevItems => prevItems.map(item => {
      if (item.personIndices === 'all') return item;
      const newIndices = item.personIndices.filter(idx => idx < num);
      return {
        ...item,
        personIndices: newIndices.length === 0 ? 'all' : newIndices
      };
    }));
  };

  // Calculations
  const peopleNum = Math.max(1, parseInt(people) || 1);
  const tipPercent = isCustom ? (parseFloat(customTip) || 0) : tip;

  let billNum = parseFloat(bill) || 0;
  if (mode === 'itemized') {
    billNum = items.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);
  }

  const totalTip = (billNum * tipPercent) / 100;
  const totalBill = billNum + totalTip;

  // Calculate per person breakdown
  const personBreakdown = Array.from({ length: peopleNum }).map((_, idx) => {
    let baseShare = 0;
    if (mode === 'equal') {
      baseShare = billNum / peopleNum;
    } else {
      // Sum items assigned to this person
      items.forEach(item => {
        const price = parseFloat(item.price) || 0;
        if (item.personIndices === 'all') {
          baseShare += price / peopleNum;
        } else if (item.personIndices.includes(idx)) {
          baseShare += price / item.personIndices.length;
        }
      });
    }

    const tipShare = (baseShare / (billNum || 1)) * totalTip;
    let total = baseShare + tipShare;

    // Apply rounding
    if (rounding > 0) {
      total = Math.ceil(total / rounding) * rounding;
    }

    return {
      id: idx,
      name: personNames[idx] || `Person ${idx + 1}`,
      base: baseShare,
      tip: tipShare,
      total: total
    };
  });

  const perPerson = mode === 'equal' ? (personBreakdown[0]?.total || 0) : 0; // Only relevant for equal split display
  const tipPerPerson = mode === 'equal' ? (personBreakdown[0]?.tip || 0) : 0;

  const chartData = [
    { name: 'Base Bill', value: billNum, color: '#4f46e5' },
    { name: 'Total Tip', value: totalTip, color: '#10b981' },
  ];

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(36).substr(2, 9), name: '', price: '', personIndices: 'all' }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: 'name' | 'price' | 'personIndices', value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const togglePersonInItem = (itemId: string, personIdx: number) => {
    setItems(items.map(item => {
      if (item.id !== itemId) return item;
      
      let newIndices: number[] | 'all';
      if (item.personIndices === 'all') {
        newIndices = [personIdx];
      } else {
        if (item.personIndices.includes(personIdx)) {
          newIndices = item.personIndices.filter(i => i !== personIdx);
          if (newIndices.length === 0) newIndices = 'all';
        } else {
          newIndices = [...item.personIndices, personIdx];
        }
      }
      return { ...item, personIndices: newIndices };
    }));
  };

  const updatePersonName = (idx: number, name: string) => {
    setPersonNames(prev => {
      const newNames = [...prev];
      newNames[idx] = name;
      return newNames;
    });
  };

  const rollDice = () => {
    setIsRolling(true);
    setRandomPayer(null);
    setTimeout(() => {
      const winner = Math.floor(Math.random() * peopleNum);
      setRandomPayer(winner);
      setIsRolling(false);
    }, 1500);
  };

  const shareSummary = () => {
    const roundedTotal = personBreakdown.reduce((sum, p) => sum + p.total, 0);
    const summary = [
      `📊 Kanya-Kanya Split Summary`,
      `💰 Base Bill: ₱${billNum.toFixed(2)}`,
      `✨ Tip (${tipPercent}%): ₱${totalTip.toFixed(2)}`,
      rounding > 0 ? `🎯 Rounded Total: ₱${roundedTotal.toFixed(2)} (₱${rounding} rounding)` : `💰 Total Bill: ₱${totalBill.toFixed(2)}`,
      `👥 Split between ${peopleNum} people`,
      `-------------------`,
      ...personBreakdown.map(p => `👤 ${p.name}: ₱${p.total.toFixed(2)}`),
      randomPayer !== null ? `\n🎲 Random Payer: ${personNames[randomPayer]}` : '',
    ].filter(Boolean).join('\n');

    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setBill('');
    setPeople('1');
    setTip(15);
    setCustomTip('');
    setIsCustom(false);
    setItems([]);
    setRounding(0);
    setRandomPayer(null);
    setPersonNames(['Person 1']);
  };

  const saveToHistory = () => {
    if (billNum <= 0) return;

    const generateId = () => {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
      }
      return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    };

    const roundedTotal = personBreakdown.reduce((sum, p) => sum + p.total, 0);

    const newItem: HistoryItem = {
      id: generateId(),
      date: new Date().toISOString(),
      total: roundedTotal, // Use sum of rounded shares for history consistency
      peopleCount: peopleNum,
      mode,
      items: mode === 'itemized' ? items.map(i => ({ name: i.name, price: parseFloat(i.price) || 0 })) : undefined,
      breakdown: personBreakdown.map(p => ({ name: p.name, total: p.total }))
    };

    setHistory(prev => [newItem, ...prev]);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
    setShowConfirmClear(false);
  };

  // Analytics Data
  const analyticsData = React.useMemo(() => {
    const spendingByPerson: Record<string, number> = {};
    history.forEach(item => {
      item.breakdown.forEach(p => {
        spendingByPerson[p.name] = (spendingByPerson[p.name] || 0) + p.total;
      });
    });

    return Object.entries(spendingByPerson)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [history]);

  const monthlySpending = React.useMemo(() => {
    const months: Record<string, number> = {};
    history.forEach(item => {
      const date = new Date(item.date);
      const monthYear = date.toLocaleString('default', { month: 'short', year: '2-digit' });
      months[monthYear] = (months[monthYear] || 0) + item.total;
    });

    return Object.entries(months)
      .map(([name, total]) => ({ name, total }))
      .reverse()
      .slice(0, 6);
  }, [history]);

  return (
    <main className={cn(
      "min-h-screen transition-colors duration-300 font-sans selection:bg-indigo-100 relative",
      theme === 'dark' ? "bg-[#0f172a] text-slate-100" : "bg-[#f8fafc] text-slate-900"
    )}>
      <FloatingMoney />
      <div className="max-w-4xl mx-auto px-4 py-12 md:py-20 relative z-10">
        {/* Header */}
        <header className="mb-12 text-center relative">
          <div className="absolute top-0 right-0 flex gap-2">
            <button 
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className={cn(
                "p-3 rounded-2xl transition-all flex items-center justify-center shadow-sm border",
                theme === 'dark' 
                  ? "bg-slate-800 text-yellow-400 border-slate-700 hover:bg-slate-700" 
                  : "bg-white text-slate-600 border-slate-100 hover:border-indigo-200"
              )}
              aria-label="Toggle Theme"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className={cn(
                "p-3 rounded-2xl transition-all flex items-center gap-2 font-bold text-sm shadow-sm border",
                showHistory 
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-lg" 
                  : theme === 'dark'
                    ? "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                    : "bg-white text-slate-600 border-slate-100 hover:border-indigo-200"
              )}
            >
              {showHistory ? <ArrowLeft size={18} /> : <History size={18} />}
              <span className="hidden sm:inline">{showHistory ? 'Back' : 'History'}</span>
            </button>
          </div>
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-4",
              theme === 'dark' ? "bg-indigo-900/30 text-indigo-400" : "bg-indigo-50 text-indigo-600"
            )}
          >
            <DollarSign size={14} />
            Smart Splitter
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className={cn(
              "text-4xl md:text-5xl font-bold tracking-tight mb-4",
              theme === 'dark' ? "text-white" : "text-slate-900"
            )}
          >
            Kanya <span className="text-indigo-600">Kanya</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className={cn(
              "max-w-md mx-auto",
              theme === 'dark' ? "text-slate-400" : "text-slate-500"
            )}
          >
            The simplest way to calculate tips and split bills with friends without the headache.
          </motion.p>
        </header>

        <AnimatePresence mode="wait">
          {showHistory ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Analytics Dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className={cn(
                  "rounded-3xl p-8 shadow-sm border transition-colors",
                  theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"
                )}>
                  <h3 className={cn(
                    "text-sm font-bold flex items-center gap-2 mb-6",
                    theme === 'dark' ? "text-slate-200" : "text-slate-700"
                  )}>
                    <TrendingUp size={16} className="text-indigo-500" />
                    Top Spenders
                  </h3>
                  <div className="h-64 w-full">
                    {analyticsData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analyticsData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? "#334155" : "#f1f5f9"} />
                          <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} stroke={theme === 'dark' ? "#94a3b8" : "#64748b"} />
                          <YAxis fontSize={10} axisLine={false} tickLine={false} stroke={theme === 'dark' ? "#94a3b8" : "#64748b"} />
                          <RechartsTooltip 
                            cursor={{ fill: theme === 'dark' ? '#1e293b' : '#f8fafc' }}
                            contentStyle={{ 
                              borderRadius: '12px', 
                              border: 'none', 
                              backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                              color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                            }}
                          />
                          <Bar dataKey="total" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
                        No data yet
                      </div>
                    )}
                  </div>
                </div>

                <div className={cn(
                  "rounded-3xl p-8 shadow-sm border transition-colors",
                  theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"
                )}>
                  <h3 className={cn(
                    "text-sm font-bold flex items-center gap-2 mb-6",
                    theme === 'dark' ? "text-slate-200" : "text-slate-700"
                  )}>
                    <BarChart3 size={16} className="text-emerald-500" />
                    Monthly Spending
                  </h3>
                  <div className="h-64 w-full">
                    {monthlySpending.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlySpending}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? "#334155" : "#f1f5f9"} />
                          <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} stroke={theme === 'dark' ? "#94a3b8" : "#64748b"} />
                          <YAxis fontSize={10} axisLine={false} tickLine={false} stroke={theme === 'dark' ? "#94a3b8" : "#64748b"} />
                          <RechartsTooltip 
                            cursor={{ fill: theme === 'dark' ? '#1e293b' : '#f8fafc' }}
                            contentStyle={{ 
                              borderRadius: '12px', 
                              border: 'none', 
                              backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                              color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                            }}
                          />
                          <Bar dataKey="total" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
                        No data yet
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* History List */}
              <div className={cn(
                "rounded-3xl p-8 shadow-sm border transition-colors",
                theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"
              )}>
                <div className="flex items-center justify-between mb-8">
                  <h2 className={cn("text-xl font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>Recent Splits</h2>
                  {history.length > 0 && (
                    <button 
                      onClick={() => setShowConfirmClear(true)}
                      className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {history.length > 0 ? (
                    history.map((item) => (
                      <div key={item.id} className={cn(
                        "group rounded-2xl p-6 border transition-all",
                        theme === 'dark' ? "bg-slate-900/50 border-slate-700 hover:border-indigo-500/50" : "bg-slate-50 border-slate-100 hover:border-indigo-200"
                      )}>
                        <div className="flex flex-wrap justify-between items-start gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={cn("text-sm font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>₱{item.total.toLocaleString()}</span>
                              <span className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider",
                                theme === 'dark' ? "bg-indigo-900/40 text-indigo-300" : "bg-indigo-100 text-indigo-600"
                              )}>
                                {item.mode}
                              </span>
                            </div>
                            <div className={cn("flex items-center gap-3 text-xs font-medium", theme === 'dark' ? "text-slate-500" : "text-slate-400")}>
                              <span className="flex items-center gap-1">
                                <Calendar size={12} />
                                {new Date(item.date).toLocaleDateString()}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users size={12} />
                                {item.peopleCount} people
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap gap-2 max-w-md">
                            {item.breakdown.map((p, i) => (
                              <div key={i} className={cn(
                                "flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-bold transition-colors",
                                theme === 'dark' 
                                  ? "bg-slate-800 border-slate-700 text-slate-300" 
                                  : "bg-white border-slate-200 text-slate-600"
                              )}>
                                <User size={10} className="text-indigo-400" />
                                {p.name}: ₱{p.total.toLocaleString()}
                              </div>
                            ))}
                          </div>

                          <button 
                            onClick={() => deleteHistoryItem(item.id)}
                            className={cn(
                              "opacity-0 group-hover:opacity-100 transition-all p-2",
                              theme === 'dark' ? "text-slate-600 hover:text-red-400" : "text-slate-300 hover:text-red-500"
                            )}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-20 space-y-4">
                      <div className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center mx-auto",
                        theme === 'dark' ? "bg-slate-800 text-slate-700" : "bg-slate-100 text-slate-300"
                      )}>
                        <History size={32} />
                      </div>
                      <p className={cn("font-medium", theme === 'dark' ? "text-slate-600" : "text-slate-400")}>No history yet. Start splitting!</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              {/* Input Section */}
              <motion.section 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-6"
              >
            {/* Mode Toggle */}
            <div className={cn(
              "rounded-2xl p-2 shadow-sm border flex gap-2 transition-colors",
              theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"
            )}>
              <button 
                onClick={() => setMode('equal')}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all",
                  mode === 'equal' 
                    ? "bg-indigo-600 text-white shadow-md" 
                    : theme === 'dark' ? "text-slate-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-50"
                )}
              >
                <LayoutGrid size={18} />
                Equal Split
              </button>
              <button 
                onClick={() => setMode('itemized')}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all",
                  mode === 'itemized' 
                    ? "bg-indigo-600 text-white shadow-md" 
                    : theme === 'dark' ? "text-slate-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-50"
                )}
              >
                <List size={18} />
                Itemized
              </button>
            </div>

            <div className={cn(
              "rounded-3xl p-8 shadow-sm border space-y-8 transition-colors",
              theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"
            )}>
              {/* Number of People (Always visible) */}
              <div className="space-y-4">
                <div className="space-y-3">
                  <label className={cn(
                    "flex items-center gap-2 text-sm font-medium",
                    theme === 'dark' ? "text-slate-300" : "text-slate-600"
                  )}>
                    <Users size={16} className="text-indigo-500" />
                    Number of People
                  </label>
                  <div className="relative group">
                    <span className={cn(
                      "absolute left-4 top-1/2 -translate-y-1/2 transition-colors",
                      theme === 'dark' ? "text-slate-600 group-focus-within:text-indigo-400" : "text-slate-400 group-focus-within:text-indigo-500"
                    )}>
                      <Users size={18} />
                    </span>
                    <input 
                      type="number" 
                      min="1"
                      value={people}
                      onChange={(e) => handlePeopleChange(e.target.value)}
                      className={cn(
                        "w-full border-none rounded-2xl py-4 pl-12 pr-4 text-xl font-semibold focus:ring-2 focus:ring-indigo-500 transition-all outline-none",
                        theme === 'dark' ? "bg-slate-900/50 text-white placeholder-slate-700" : "bg-slate-50 text-slate-900"
                      )}
                    />
                  </div>
                </div>

                {/* Person Names Editor */}
                <div className="space-y-2">
                  <p className={cn(
                    "text-[10px] font-bold uppercase tracking-wider",
                    theme === 'dark' ? "text-slate-500" : "text-slate-400"
                  )}>Edit Names</p>
                  <div className="flex flex-wrap gap-2 max-h-[120px] overflow-y-auto pr-2 custom-scrollbar">
                    {personNames.map((name, idx) => (
                      <input
                        key={idx}
                        value={name}
                        onChange={(e) => updatePersonName(idx, e.target.value)}
                        className={cn(
                          "border-none rounded-lg py-1.5 px-3 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 outline-none w-24 transition-colors",
                          theme === 'dark' ? "bg-slate-900/50 text-slate-300" : "bg-slate-50 text-slate-900"
                        )}
                        placeholder={`P${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {mode === 'equal' ? (
                /* Bill Input */
                <div className="space-y-3">
                  <label className={cn(
                    "flex items-center gap-2 text-sm font-medium",
                    theme === 'dark' ? "text-slate-300" : "text-slate-600"
                  )}>
                    <Receipt size={16} className="text-indigo-500" />
                    Bill Amount
                  </label>
                  <div className="relative group">
                    <span className={cn(
                      "absolute left-4 top-1/2 -translate-y-1/2 transition-colors",
                      theme === 'dark' ? "text-slate-600 group-focus-within:text-indigo-400" : "text-slate-400 group-focus-within:text-indigo-500"
                    )}>
                      ₱
                    </span>
                    <input 
                      type="number" 
                      placeholder="0.00"
                      value={bill}
                      onChange={(e) => setBill(e.target.value)}
                      className={cn(
                        "w-full border-none rounded-2xl py-4 pl-10 pr-4 text-xl font-semibold focus:ring-2 focus:ring-indigo-500 transition-all outline-none",
                        theme === 'dark' ? "bg-slate-900/50 text-white placeholder-slate-700" : "bg-slate-50 text-slate-900"
                      )}
                    />
                  </div>
                </div>
              ) : (
                /* Itemized List */
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className={cn(
                      "flex items-center gap-2 text-sm font-medium",
                      theme === 'dark' ? "text-slate-300" : "text-slate-600"
                    )}>
                      <Receipt size={16} className="text-indigo-500" />
                      Items List
                    </label>
                    <button 
                      onClick={addItem}
                      className={cn(
                        "text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1",
                        theme === 'dark' ? "text-indigo-400 bg-indigo-900/30 hover:bg-indigo-900/50" : "text-indigo-600 bg-indigo-50 hover:bg-indigo-100"
                      )}
                    >
                      <Plus size={14} /> Add Item
                    </button>
                  </div>
                  
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    <AnimatePresence initial={false}>
                      {items.map((item) => (
                        <motion.div 
                          key={item.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className={cn(
                            "p-4 rounded-2xl space-y-3 border transition-colors",
                            theme === 'dark' ? "bg-slate-900/30 border-slate-700" : "bg-slate-50 border-slate-100"
                          )}
                        >
                          <div className="flex gap-3">
                            <input 
                              placeholder="Item name"
                              value={item.name}
                              onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                              className={cn(
                                "flex-1 border-none rounded-xl py-2 px-3 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-colors",
                                theme === 'dark' ? "bg-slate-800 text-white placeholder-slate-600" : "bg-white text-slate-900 placeholder-slate-400"
                              )}
                            />
                            <div className="relative w-24">
                              <span className={cn(
                                "absolute left-2 top-1/2 -translate-y-1/2 text-xs transition-colors",
                                theme === 'dark' ? "text-slate-600" : "text-slate-400"
                              )}>₱</span>
                              <input 
                                type="number"
                                placeholder="0"
                                value={item.price}
                                onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                                className={cn(
                                  "w-full border-none rounded-xl py-2 pl-5 pr-2 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-colors",
                                  theme === 'dark' ? "bg-slate-800 text-white placeholder-slate-600" : "bg-white text-slate-900 placeholder-slate-400"
                                )}
                              />
                            </div>
                            <button 
                              onClick={() => removeItem(item.id)}
                              className={cn(
                                "transition-colors",
                                theme === 'dark' ? "text-slate-700 hover:text-red-400" : "text-slate-300 hover:text-red-500"
                              )}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              onClick={() => updateItem(item.id, 'personIndices', 'all')}
                              className={cn(
                                "whitespace-nowrap px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                                item.personIndices === 'all' 
                                  ? "bg-indigo-600 text-white" 
                                  : theme === 'dark' ? "bg-slate-800 text-slate-500 border border-slate-700" : "bg-white text-slate-400 border border-slate-100"
                              )}
                            >
                              Shared
                            </button>
                            {Array.from({ length: peopleNum }).map((_, idx) => (
                              <button
                                key={idx}
                                onClick={() => togglePersonInItem(item.id, idx)}
                                className={cn(
                                  "whitespace-nowrap px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                                  item.personIndices !== 'all' && item.personIndices.includes(idx)
                                    ? "bg-indigo-600 text-white"
                                    : theme === 'dark' ? "bg-slate-800 text-slate-500 border border-slate-700" : "bg-white text-slate-400 border border-slate-100"
                                )}
                              >
                                {personNames[idx] || `P${idx + 1}`}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {items.length === 0 && (
                      <div className={cn(
                        "text-center py-8 text-sm italic transition-colors",
                        theme === 'dark' ? "text-slate-600" : "text-slate-400"
                      )}>
                        No items added yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tip Selection */}
              <div className="space-y-3">
                <label className={cn(
                  "flex items-center gap-2 text-sm font-medium",
                  theme === 'dark' ? "text-slate-300" : "text-slate-600"
                )}>
                  <Percent size={16} className="text-indigo-500" />
                  Select Tip %
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[0, 5, 10, 15, 20, 25].map((val) => (
                    <button
                      key={val}
                      onClick={() => {
                        setTip(val);
                        setIsCustom(false);
                      }}
                      className={cn(
                        "py-3 rounded-xl font-semibold transition-all",
                        !isCustom && tip === val 
                          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-105" 
                          : theme === 'dark' ? "bg-slate-800 text-slate-400 hover:bg-slate-700" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      {val}%
                    </button>
                  ))}
                  <button
                    onClick={() => setIsCustom(true)}
                    className={cn(
                      "py-3 rounded-xl font-semibold transition-all",
                      isCustom 
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-105" 
                        : theme === 'dark' ? "bg-slate-800 text-slate-400 hover:bg-slate-700" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    Custom
                  </button>
                </div>
                <AnimatePresence>
                  {isCustom && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="pt-2"
                    >
                      <input 
                        type="number" 
                        placeholder="Custom %"
                        value={customTip}
                        onChange={(e) => setCustomTip(e.target.value)}
                        className={cn(
                          "w-full border-none rounded-xl py-3 px-4 font-semibold focus:ring-2 focus:ring-indigo-500 transition-all outline-none",
                          theme === 'dark' ? "bg-slate-800 text-white placeholder-slate-600" : "bg-slate-50 text-slate-900 placeholder-slate-400"
                        )}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Cash Rounding */}
              <div className="space-y-3">
                <label className={cn(
                  "flex items-center gap-2 text-sm font-medium",
                  theme === 'dark' ? "text-slate-300" : "text-slate-600"
                )}>
                  <Coins size={16} className="text-indigo-500" />
                  Smart Cash Rounding
                  <div className="group relative ml-auto">
                    <Info size={14} className={cn(
                      "cursor-help transition-colors",
                      theme === 'dark' ? "text-slate-600" : "text-slate-400"
                    )} />
                    <div className={cn(
                      "absolute bottom-full right-0 mb-2 hidden group-hover:block w-48 p-2 text-[10px] rounded-lg shadow-xl z-50 leading-relaxed font-normal transition-colors",
                      theme === 'dark' ? "bg-slate-700 text-slate-200 border border-slate-600" : "bg-slate-800 text-white"
                    )}>
                      Rounding up to the nearest ₱1, ₱5, or ₱10 makes it easier to pay with cash and avoids dealing with small change.
                    </div>
                  </div>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 5, 10].map((val) => (
                    <button
                      key={val}
                      onClick={() => setRounding(val)}
                      className={cn(
                        "py-2 rounded-lg text-xs font-bold transition-all",
                        rounding === val 
                          ? "bg-indigo-600 text-white shadow-md" 
                          : theme === 'dark' ? "bg-slate-800 text-slate-400 hover:bg-slate-700" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                      )}
                    >
                      {val === 0 ? 'None' : `₱${val}`}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={reset}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-4 rounded-2xl transition-all font-medium",
                  theme === 'dark' ? "text-slate-500 hover:text-indigo-400 hover:bg-indigo-900/20" : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                )}
              >
                <RotateCcw size={18} />
                Reset Calculator
              </button>
            </div>
          </motion.section>

          {/* Result Section */}
          <motion.section 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="space-y-6"
          >
            {/* Main Result Card */}
            <div className={cn(
              "rounded-3xl p-8 text-white relative overflow-hidden transition-all",
              theme === 'dark' ? "bg-indigo-700 shadow-2xl shadow-indigo-950/50" : "bg-indigo-600 shadow-xl shadow-indigo-100"
            )}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-400/20 rounded-full -ml-12 -mb-12 blur-xl" />
              
              <div className="relative z-10 space-y-8">
                {mode === 'equal' ? (
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-indigo-100 text-sm font-medium mb-1">Total per person</p>
                      <h2 className="text-5xl font-bold tracking-tight">
                        ₱{perPerson.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </h2>
                    </div>
                    <div className="text-right">
                      <p className="text-indigo-100 text-xs font-medium mb-1">Tip per person</p>
                      <p className="text-xl font-semibold">
                        ₱{tipPerPerson.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-indigo-100 text-sm font-medium">Individual Breakdown</p>
                    <div className={cn(
                      "grid grid-cols-1 gap-3 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar-white",
                      theme === 'dark' ? "scrollbar-dark" : ""
                    )}>
                      {personBreakdown.map((p) => (
                        <div key={p.id} className="flex justify-between items-center bg-white/10 p-3 rounded-xl">
                          <span className="text-xs font-bold uppercase tracking-wider truncate max-w-[120px]">{p.name}</span>
                          <span className="text-lg font-bold">₱{p.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="h-px bg-white/20 w-full" />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-indigo-100 text-xs font-medium mb-1 uppercase tracking-wider">
                      {rounding > 0 ? 'Rounded Total' : 'Total Bill'}
                    </p>
                    <p className="text-2xl font-bold">
                      ₱{ (rounding > 0 ? personBreakdown.reduce((sum, p) => sum + p.total, 0) : totalBill).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-indigo-100 text-xs font-medium mb-1 uppercase tracking-wider">Total Tip</p>
                    <p className="text-2xl font-bold">
                      ₱{totalTip.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <button 
                      onClick={shareSummary}
                      className="flex-1 bg-white text-indigo-600 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-indigo-50 transition-all"
                    >
                      {copied ? <Check size={18} /> : <Share2 size={18} />}
                      {copied ? 'Copied!' : 'Share Summary'}
                    </button>
                    <button 
                      onClick={rollDice}
                      disabled={isRolling}
                      className="flex-1 bg-indigo-500 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-indigo-400 transition-all disabled:opacity-50"
                    >
                      <Dice5 size={18} className={isRolling ? "animate-spin" : ""} />
                      {isRolling ? 'Rolling...' : 'Who Pays?'}
                    </button>
                  </div>
                  <button 
                    onClick={saveToHistory}
                    disabled={billNum <= 0}
                    className={cn(
                      "w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all border-2",
                      saveSuccess 
                        ? "bg-emerald-500 border-emerald-500 text-white" 
                        : "bg-transparent border-white/20 text-white hover:bg-white/10"
                    )}
                  >
                    {saveSuccess ? <Check size={18} /> : <History size={18} />}
                    {saveSuccess ? 'Saved to History!' : 'Save this Split'}
                  </button>
                </div>
                
                <AnimatePresence>
                  {randomPayer !== null && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-emerald-500 text-white p-4 rounded-2xl text-center font-bold shadow-lg"
                    >
                      🎉 {personNames[randomPayer]} will pay the bill!
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Visual Breakdown Card */}
            <div className={cn(
              "rounded-3xl p-8 shadow-sm border transition-colors",
              theme === 'dark' ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"
            )}>
              <div className="flex items-center justify-between mb-6">
                <h3 className={cn(
                  "text-sm font-bold flex items-center gap-2",
                  theme === 'dark' ? "text-slate-300" : "text-slate-700"
                )}>
                  <PieChartIcon size={16} className="text-indigo-500" />
                  Visual Breakdown
                </h3>
                <span className={cn(
                  "text-xs font-medium",
                  theme === 'dark' ? "text-slate-600" : "text-slate-400"
                )}>Auto-calculated</span>
              </div>
              
              <div className="h-64 w-full">
                {billNum > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ 
                          borderRadius: '12px', 
                          border: 'none', 
                          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                          backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                          color: theme === 'dark' ? '#f8fafc' : '#0f172a'
                        }}
                        itemStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a' }}
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36}
                        formatter={(value) => (
                          <span className={cn(
                            "text-xs font-medium",
                            theme === 'dark' ? "text-slate-400" : "text-slate-600"
                          )}>{value}</span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className={cn(
                    "h-full w-full flex flex-col items-center justify-center gap-3",
                    theme === 'dark' ? "text-slate-700" : "text-slate-300"
                  )}>
                    <div className={cn(
                      "w-20 h-20 rounded-full border-4 border-dashed flex items-center justify-center",
                      theme === 'dark' ? "border-slate-800" : "border-slate-100"
                    )}>
                      <DollarSign size={32} />
                    </div>
                    <p className="text-sm font-medium">Enter a bill amount to see breakdown</p>
                  </div>
                )}
              </div>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>

        {/* Footer Info */}
        <footer className="mt-16 text-center space-y-4">
          <div className="flex items-center justify-center gap-6 text-slate-400">
            <div className={cn(
              "flex items-center gap-2 text-xs font-medium",
              theme === 'dark' ? "text-slate-500" : "text-slate-400"
            )}>
              <div className="w-2 h-2 rounded-full bg-indigo-500" />
              Base Bill
            </div>
            <div className={cn(
              "flex items-center gap-2 text-xs font-medium",
              theme === 'dark' ? "text-slate-500" : "text-slate-400"
            )}>
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              Tip Amount
            </div>
          </div>
          <p className={cn(
            "text-[10px] uppercase tracking-[0.2em] font-bold",
            theme === 'dark' ? "text-slate-700" : "text-slate-300"
          )}>
            Kanya-Kanya &copy; 2026
          </p>
        </footer>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmClear && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirmClear(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className={cn(
                "relative w-full max-w-sm rounded-3xl p-8 shadow-2xl border transition-colors",
                theme === 'dark' ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100"
              )}
            >
              <div className="text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                  <Trash2 size={32} />
                </div>
                <h3 className={cn("text-xl font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>Clear History?</h3>
                <p className={cn("text-sm", theme === 'dark' ? "text-slate-400" : "text-slate-500")}>
                  This will permanently delete all your saved splits. This action cannot be undone.
                </p>
                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => setShowConfirmClear(false)}
                    className={cn(
                      "flex-1 py-3 rounded-xl font-bold text-sm transition-all",
                      theme === 'dark' ? "bg-slate-700 text-slate-300 hover:bg-slate-600" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={clearHistory}
                    className="flex-1 py-3 rounded-xl font-bold text-sm bg-red-600 text-white hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
