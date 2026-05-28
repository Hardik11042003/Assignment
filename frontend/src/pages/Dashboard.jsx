import { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import * as XLSX from "xlsx";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Plus,
  Search,
  FileSpreadsheet,
  LogOut,
  Moon,
  Sun,
  Trash2,
  Phone,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  User,
  MessageSquare,
  MapPin,
  TrendingUp,
  Award,
  Sparkles
} from "lucide-react";
import toast from "react-hot-toast";

function Dashboard() {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved === "dark" || !saved;
  });
  
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "leads" | "analytics"
  const [showAddModal, setShowAddModal] = useState(false);
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const [isFiltered, setIsFiltered] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  
  const [form, setForm] = useState({
    name: "",
    phone: "",
    source: "",
    notes: "",
  });

  const leadsPerPage = 6;

  // Toggle Theme
  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  // Auth Guard & Fetch
  const fetchLeads = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      const res = await axios.get("http://127.0.0.1:5000/leads", {
        headers: { Authorization: token },
      });
      setLeads(res.data);
    } catch (error) {
      console.error(error);
      if (error.response?.status === 401) {
        toast.error("Session expired. Please log in again.");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        toast.error("Failed to fetch leads");
      }
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    toast.success("Logged out successfully");
    setTimeout(() => {
      window.location.href = "/login";
    }, 500);
  };

  // Add Lead
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.source) {
      return toast.error("Please fill in all required fields");
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      return toast.error("Please enter a valid 10-digit phone number");
    }

    const toastId = toast.loading("Adding new lead...");
    try {
      await axios.post("http://127.0.0.1:5000/leads", form, {
        headers: { Authorization: localStorage.getItem("token") },
      });

      setForm({ name: "", phone: "", source: "", notes: "" });
      setShowAddModal(false);
      toast.success("Lead added successfully!", { id: toastId });
      fetchLeads();
    } catch (error) {
      console.error(error);
      toast.error("Failed to add lead", { id: toastId });
    }
  };

  // Update Lead Status
  const updateStatus = async (id, status) => {
    const toastId = toast.loading("Updating status...");
    try {
      await axios.put(
        `http://127.0.0.1:5000/update-status/${id}`,
        { status },
        { headers: { Authorization: localStorage.getItem("token") } }
      );
      toast.success(`Status updated to ${status}`, { id: toastId });
      fetchLeads();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update status", { id: toastId });
    }
  };

  // Delete Lead
  const deleteLead = async (id) => {
    if (!window.confirm("Are you sure you want to delete this lead?")) return;

    const toastId = toast.loading("Deleting lead...");
    try {
      await axios.delete(`http://127.0.0.1:5000/delete-lead/${id}`, {
        headers: { Authorization: localStorage.getItem("token") },
      });
      toast.success("Lead deleted successfully", { id: toastId });
      fetchLeads();
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete lead", { id: toastId });
    }
  };

  // Date Filtering on Backend
  const handleDateFilter = async (e) => {
    e.preventDefault();
    if (!dateRange.start || !dateRange.end) {
      return toast.error("Please select both start and end dates");
    }

    const toastId = toast.loading("Filtering leads...");
    try {
      const res = await axios.get(
        `http://127.0.0.1:5000/filter-leads?start=${dateRange.start}&end=${dateRange.end}`,
        { headers: { Authorization: localStorage.getItem("token") } }
      );
      setLeads(res.data);
      setIsFiltered(true);
      setCurrentPage(1);
      toast.success("Leads filtered by date range", { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error("Failed to filter leads", { id: toastId });
    }
  };

  const clearDateFilter = () => {
    setDateRange({ start: "", end: "" });
    setIsFiltered(false);
    fetchLeads();
    toast.success("Filters cleared");
  };

  // Export to Excel
  const exportExcel = () => {
    if (leads.length === 0) {
      return toast.error("No lead data to export");
    }
    const cleanLeads = leads.map(({ id, name, phone, source, status, notes, created_at }) => ({
      ID: id,
      Name: name,
      Phone: phone,
      Source: source,
      Status: status || "Interested",
      Notes: notes || "",
      "Created At": created_at ? new Date(created_at).toLocaleString() : ""
    }));

    const worksheet = XLSX.utils.json_to_sheet(cleanLeads);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Leads");
    XLSX.writeFile(workbook, `leads_export_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success("Excel exported successfully");
  };

  // Client-Side Search and Status Filter
  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = lead.name.toLowerCase().includes(search.toLowerCase()) || 
                          (lead.phone && lead.phone.includes(search)) ||
                          (lead.notes && lead.notes.toLowerCase().includes(search.toLowerCase()));
    
    const leadStatus = lead.status || "Interested";
    const matchesStatus = statusFilter === "All" || leadStatus === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Pagination calculations
  const totalLeads = leads.length;
  const filteredCount = filteredLeads.length;
  const lastIndex = currentPage * leadsPerPage;
  const firstIndex = lastIndex - leadsPerPage;
  const currentLeads = filteredLeads.slice(firstIndex, lastIndex);
  const totalPages = Math.ceil(filteredCount / leadsPerPage) || 1;

  // Metrics
  const converted = leads.filter((lead) => (lead.status || "") === "Converted").length;
  const interested = leads.filter((lead) => (lead.status || "Interested") === "Interested").length;
  const notInterested = leads.filter((lead) => (lead.status || "") === "Not Interested").length;
  const conversionRate = totalLeads ? Math.round((converted / totalLeads) * 100) : 0;

  // Chart Data Preparation
  const statusChartData = [
    { name: "Converted", value: converted, color: "#10b981" },
    { name: "Interested", value: interested, color: "#6366f1" },
    { name: "Not Interested", value: notInterested, color: "#ef4444" }
  ].filter(d => d.value > 0);

  // Lead Timeline Accumulation Data
  const getTimelineData = () => {
    const groups = {};
    leads.forEach((lead) => {
      const date = lead.created_at ? lead.created_at.split("T")[0] : new Date().toISOString().split("T")[0];
      groups[date] = (groups[date] || 0) + 1;
    });
    return Object.keys(groups)
      .sort()
      .map((date) => ({
        date: new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        Leads: groups[date]
      }));
  };
  const timelineData = getTimelineData();

  // Get Initials for Avatar
  const getInitials = (name) => {
    return name ? name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase() : "U";
  };

  // Avatar Gradients list
  const gradients = [
    "from-indigo-500 to-purple-600",
    "from-pink-500 to-rose-600",
    "from-emerald-400 to-teal-600",
    "from-blue-500 to-indigo-600",
    "from-orange-400 to-amber-600"
  ];
  const getAvatarGradient = (id) => gradients[(id || 0) % gradients.length];

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"}`}>
      
      {/* Sidebar & Dashboard Wrap */}
      <div className="flex flex-col md:flex-row min-h-screen">
        
        {/* Sidebar */}
        <aside className={`w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r transition-colors duration-300 ${darkMode ? "glass-panel-dark border-white/5 bg-slate-900/40" : "glass-panel-light border-slate-200 bg-white/40"} p-5 flex flex-col justify-between z-20`}>
          <div>
            {/* Sidebar Logo */}
            <div className="flex items-center gap-3 mb-8 px-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-extrabold text-lg leading-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-violet-600 dark:from-indigo-200 dark:to-violet-200">
                  ApexLeads
                </h2>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold tracking-widest uppercase">
                  Management
                </span>
              </div>
            </div>

            {/* Sidebar Navigation */}
            <nav className="space-y-1">
              <button
                onClick={() => { setActiveTab("overview"); setCurrentPage(1); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  activeTab === "overview"
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-500 hover:text-indigo-500 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Overview
              </button>

              <button
                onClick={() => { setActiveTab("leads"); setCurrentPage(1); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  activeTab === "leads"
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-500 hover:text-indigo-500 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                }`}
              >
                <Users className="w-4 h-4" />
                Leads Database
              </button>

              <button
                onClick={() => { setActiveTab("analytics"); setCurrentPage(1); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  activeTab === "analytics"
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-500 hover:text-indigo-500 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Visual Analytics
              </button>
            </nav>
          </div>

          {/* Sidebar Footer (Controls) */}
          <div className="pt-6 border-t border-slate-200 dark:border-white/5 mt-6 space-y-4">
            {/* Add Lead Trigger Button */}
            <button
              onClick={() => setShowAddModal(true)}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Lead
            </button>

            {/* Light/Dark Toggle */}
            <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-900/60 p-1.5 rounded-xl border border-slate-200/50 dark:border-white/5">
              <button
                onClick={() => setDarkMode(false)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                  !darkMode ? "bg-white text-slate-800 shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                onClick={() => setDarkMode(true)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                  darkMode ? "bg-slate-800 text-white shadow" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border border-transparent hover:border-rose-100 dark:hover:border-rose-950"
            >
              <LogOut className="w-4 h-4" />
              Logout Session
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">
                {activeTab === "overview" && "Dashboard Overview"}
                {activeTab === "leads" && "Leads Database"}
                {activeTab === "analytics" && "Visual Analytics"}
              </h1>
              <p className={`text-sm mt-1 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                {activeTab === "overview" && "High-level metrics, filtering, and system analytics."}
                {activeTab === "leads" && "Search, update statuses, filter by date, or delete records."}
                {activeTab === "analytics" && "Interactive graphical representation of lead flows."}
              </p>
            </div>

            {/* Date Filters on Dashboard (Shows on Overview & Leads tab) */}
            {activeTab !== "analytics" && (
              <form onSubmit={handleDateFilter} className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                      <Calendar className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                      className={`pl-8 pr-2.5 py-1.5 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                        darkMode ? "bg-slate-900 border-white/10 text-white" : "bg-white border-slate-200 text-slate-800"
                      } border shadow-sm`}
                      required
                    />
                  </div>
                  <span className="text-slate-400 text-xs">to</span>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                      <Calendar className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                      className={`pl-8 pr-2.5 py-1.5 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                        darkMode ? "bg-slate-900 border-white/10 text-white" : "bg-white border-slate-200 text-slate-800"
                      } border shadow-sm`}
                      required
                    />
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3 rounded-lg shadow-sm transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Filter className="w-3 h-3" />
                    Apply
                  </button>

                  {isFiltered && (
                    <button
                      type="button"
                      onClick={clearDateFilter}
                      className="bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-slate-700 dark:text-slate-300 text-xs font-semibold py-2 px-3 rounded-lg transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Quick Metrics Banner */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
              {/* Total Leads */}
              <div className={`rounded-2xl p-5 transition-all duration-300 ${
                darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"
              } border hover:scale-[1.02] relative overflow-hidden group`}>
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl translate-x-4 -translate-y-4 group-hover:scale-125 transition-transform duration-500"></div>
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-xs font-semibold uppercase tracking-wider ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Total Leads
                  </span>
                  <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-3xl font-extrabold tracking-tight">{totalLeads}</h3>
                <div className="flex items-center gap-1 mt-2 text-xs text-indigo-500 dark:text-indigo-400 font-semibold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>All database entries</span>
                </div>
              </div>

              {/* Converted Leads */}
              <div className={`rounded-2xl p-5 transition-all duration-300 ${
                darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"
              } border hover:scale-[1.02] relative overflow-hidden group`}>
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl translate-x-4 -translate-y-4 group-hover:scale-125 transition-transform duration-500"></div>
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-xs font-semibold uppercase tracking-wider ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Converted Leads
                  </span>
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 dark:text-emerald-400">
                    <Award className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-3xl font-extrabold text-emerald-500 tracking-tight">{converted}</h3>
                <div className="flex items-center gap-1 mt-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  <Award className="w-3.5 h-3.5" />
                  <span>Closed opportunities</span>
                </div>
              </div>

              {/* Interested Leads */}
              <div className={`rounded-2xl p-5 transition-all duration-300 ${
                darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"
              } border hover:scale-[1.02] relative overflow-hidden group`}>
                <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl translate-x-4 -translate-y-4 group-hover:scale-125 transition-transform duration-500"></div>
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-xs font-semibold uppercase tracking-wider ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Interested Leads
                  </span>
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 dark:text-amber-400">
                    <Phone className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-3xl font-extrabold text-amber-500 tracking-tight">{interested}</h3>
                <div className="flex items-center gap-1 mt-2 text-xs text-amber-600 dark:text-amber-400 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <span>Follow-ups active</span>
                </div>
              </div>

              {/* Conversion Rate */}
              <div className={`rounded-2xl p-5 transition-all duration-300 ${
                darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"
              } border hover:scale-[1.02] relative overflow-hidden group`}>
                <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/10 rounded-full blur-xl translate-x-4 -translate-y-4 group-hover:scale-125 transition-transform duration-500"></div>
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-xs font-semibold uppercase tracking-wider ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Conversion Rate
                  </span>
                  <div className="p-2 rounded-xl bg-violet-500/10 text-violet-500 dark:text-violet-400">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-3xl font-extrabold tracking-tight">{conversionRate}%</h3>
                <div className="flex items-center gap-1 mt-2 text-xs text-violet-500 dark:text-violet-400 font-semibold">
                  <div className="w-full bg-slate-200 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-500 to-violet-600 h-full rounded-full" style={{ width: `${conversionRate}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              {/* Graphic Summary Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Timeline Chart */}
                <div className={`lg:col-span-2 rounded-2xl p-6 ${darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"} border`}>
                  <h3 className="text-lg font-bold mb-4">Leads Generation Trend</h3>
                  <div className="h-72">
                    {timelineData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                        No temporal data available
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={timelineData}>
                          <defs>
                            <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                          <XAxis dataKey="date" stroke={darkMode ? "#94a3b8" : "#64748b"} fontSize={11} tickLine={false} />
                          <YAxis stroke={darkMode ? "#94a3b8" : "#64748b"} fontSize={11} tickLine={false} allowDecimals={false} />
                          <Tooltip 
                            contentStyle={{ 
                              background: darkMode ? "#1e293b" : "#ffffff", 
                              borderColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
                              color: darkMode ? "#fff" : "#000",
                              borderRadius: '8px'
                            }} 
                          />
                          <Area type="monotone" dataKey="Leads" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorLeads)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Pie Chart distribution */}
                <div className={`rounded-2xl p-6 ${darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"} border flex flex-col justify-between`}>
                  <h3 className="text-lg font-bold mb-4">Lead Status Distribution</h3>
                  <div className="h-48 flex items-center justify-center">
                    {statusChartData.length === 0 ? (
                      <div className="text-slate-400 text-sm">No status data available</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusChartData}
                            innerRadius={55}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {statusChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              background: darkMode ? "#1e293b" : "#ffffff", 
                              borderColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
                              borderRadius: '8px' 
                            }} 
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                  {/* Custom Legend */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs mt-4">
                    <div className="flex flex-col items-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mb-1"></span>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Converted</span>
                      <span className="font-bold">{converted}</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 mb-1"></span>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Interested</span>
                      <span className="font-bold">{interested}</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 mb-1"></span>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Not Int.</span>
                      <span className="font-bold">{notInterested}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Ribbon & Top list preview */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-white/5">
                <h3 className="text-xl font-bold">Recent Leads</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab("leads")}
                    className="text-xs text-indigo-500 hover:text-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold cursor-pointer"
                  >
                    View All Leads Database &rarr;
                  </button>
                </div>
              </div>

              {/* Quick Leads Preview (List) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {leads.slice(0, 3).map((lead) => {
                  const leadStatus = lead.status || "Interested";
                  return (
                    <div
                      key={lead.id}
                      className={`p-5 rounded-2xl border transition-all duration-200 ${
                        darkMode ? "glass-card-dark hover:bg-slate-800/40" : "glass-card-light hover:bg-white bg-white/70 shadow-sm"
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getAvatarGradient(lead.id)} text-white flex items-center justify-center font-bold text-sm shadow-md shadow-black/10`}>
                          {getInitials(lead.name)}
                        </div>
                        <div>
                          <h4 className="font-bold truncate max-w-[150px]">{lead.name}</h4>
                          <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-500"}`}>{lead.phone}</p>
                        </div>
                        <span className={`ml-auto text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                          leadStatus === "Converted" ? "bg-emerald-500/10 text-emerald-500" :
                          leadStatus === "Interested" ? "bg-indigo-500/10 text-indigo-500" :
                          "bg-rose-500/10 text-rose-500"
                        }`}>
                          {leadStatus}
                        </span>
                      </div>
                      
                      {/* Lead Details */}
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Source:</span>
                          <span className="font-semibold">{lead.source}</span>
                        </div>
                        {lead.notes && (
                          <div className="pt-2 mt-2 border-t border-slate-200/50 dark:border-white/5">
                            <span className="text-slate-400 block mb-1">Notes:</span>
                            <p className="italic text-slate-500 dark:text-slate-400 line-clamp-2">{lead.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {leads.length === 0 && (
                  <div className="col-span-full py-12 text-center text-slate-500 text-sm">
                    No leads found in database. Click "Add Lead" on the sidebar to add your first client.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LEADS DATABASE TAB */}
          {activeTab === "leads" && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                
                {/* Search Bar */}
                <div className="relative w-full lg:max-w-md">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                    placeholder="Search name, phone, or notes..."
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm ${
                      darkMode ? "glass-input-dark" : "glass-input-light"
                    }`}
                  />
                </div>

                {/* Filters Ribbon */}
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
                  
                  {/* Status Filter buttons */}
                  <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl border border-slate-200/50 dark:border-white/5">
                    {["All", "Interested", "Converted", "Not Interested"].map((status) => (
                      <button
                        key={status}
                        onClick={() => { setStatusFilter(status); setCurrentPage(1); }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer ${
                          statusFilter === status
                            ? "bg-white dark:bg-slate-800 text-indigo-500 dark:text-white shadow-sm"
                            : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  {/* Excel Export */}
                  <button
                    onClick={exportExcel}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm text-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Export
                  </button>

                </div>

              </div>

              {/* Grid / Table layout */}
              <div className={`rounded-2xl border overflow-hidden ${
                darkMode ? "glass-card-dark border-white/5" : "glass-card-light border-slate-200 shadow-sm"
              }`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className={`border-b font-bold ${darkMode ? "bg-slate-900/60 border-white/5 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-600"}`}>
                        <th className="py-4 px-5">Lead Profile</th>
                        <th className="py-4 px-5">Source</th>
                        <th className="py-4 px-5">Notes</th>
                        <th className="py-4 px-5">Timeline</th>
                        <th className="py-4 px-5">Lead Status</th>
                        <th className="py-4 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                      {currentLeads.map((lead) => {
                        const leadStatus = lead.status || "Interested";
                        return (
                          <tr
                            key={lead.id}
                            className={`group transition-all duration-150 ${
                              darkMode ? "hover:bg-slate-900/40" : "hover:bg-slate-50"
                            }`}
                          >
                            {/* Profile Column */}
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getAvatarGradient(lead.id)} text-white flex items-center justify-center font-bold text-sm shadow-md shadow-black/10 shrink-0`}>
                                  {getInitials(lead.name)}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-bold truncate max-w-[180px]">{lead.name}</h4>
                                  <span className="text-xs text-slate-400 block truncate">{lead.phone}</span>
                                </div>
                              </div>
                            </td>

                            {/* Source Column */}
                            <td className="py-4 px-5 font-medium">
                              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
                                {lead.source === "Call" && <Phone className="w-3.5 h-3.5 text-indigo-500" />}
                                {lead.source === "WhatsApp" && <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />}
                                {lead.source === "Field" && <MapPin className="w-3.5 h-3.5 text-amber-500" />}
                                <span>{lead.source}</span>
                              </div>
                            </td>

                            {/* Notes Column */}
                            <td className="py-4 px-5 max-w-xs">
                              <p className={`text-xs italic truncate ${darkMode ? "text-slate-400" : "text-slate-500"}`} title={lead.notes}>
                                {lead.notes || "No custom logs"}
                              </p>
                            </td>

                            {/* Timeline Date Column */}
                            <td className="py-4 px-5 text-xs text-slate-400">
                              {lead.created_at ? new Date(lead.created_at).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              }) : "Date Unknown"}
                            </td>

                            {/* Status Pill Select Column */}
                            <td className="py-4 px-5">
                              <div className="relative inline-block">
                                <select
                                  value={leadStatus}
                                  onChange={(e) => updateStatus(lead.id, e.target.value)}
                                  className={`appearance-none font-bold text-xs uppercase tracking-wider px-3.5 py-1.5 pr-8 rounded-full border-0 focus:ring-1 focus:ring-indigo-500 cursor-pointer ${
                                    leadStatus === "Converted" ? "bg-emerald-500/10 text-emerald-500" :
                                    leadStatus === "Interested" ? "bg-indigo-500/10 text-indigo-500" :
                                    "bg-rose-500/10 text-rose-500"
                                  }`}
                                >
                                  <option value="Interested" className="bg-slate-800 text-indigo-400 font-semibold">Interested</option>
                                  <option value="Converted" className="bg-slate-800 text-emerald-400 font-semibold">Converted</option>
                                  <option value="Not Interested" className="bg-slate-800 text-rose-400 font-semibold">Not Interested</option>
                                </select>
                                <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-slate-400">
                                  <ChevronRight className="w-3 h-3 rotate-90" />
                                </span>
                              </div>
                            </td>

                            {/* Action Button Column */}
                            <td className="py-4 px-5 text-right">
                              <button
                                onClick={() => deleteLead(lead.id)}
                                className="opacity-0 group-hover:opacity-100 p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 dark:hover:bg-rose-950/40 transition-all duration-150 cursor-pointer inline-flex items-center"
                                title="Delete Lead"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {currentLeads.length === 0 && (
                        <tr>
                          <td colSpan="6" className="py-12 text-center text-slate-400 text-sm">
                            No records matching filter rules.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination footer */}
                <div className={`px-5 py-4 flex items-center justify-between border-t ${
                  darkMode ? "border-white/5 bg-slate-900/40" : "border-slate-200 bg-slate-50"
                }`}>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Showing <strong className="font-semibold text-slate-800 dark:text-slate-200">{filteredCount ? firstIndex + 1 : 0}</strong> to{" "}
                    <strong className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(lastIndex, filteredCount)}</strong> of{" "}
                    <strong className="font-semibold text-slate-800 dark:text-slate-200">{filteredCount}</strong> results
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg border border-slate-200/50 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-white/5 transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    
                    <span className="text-xs font-semibold px-3">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg border border-slate-200/50 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-white/5 transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* VISUAL ANALYTICS TAB */}
          {activeTab === "analytics" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Status breakdown card */}
                <div className={`rounded-2xl p-6 ${darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"} border`}>
                  <h3 className="text-lg font-bold mb-2">Lead Conversion Distribution</h3>
                  <p className="text-xs text-slate-400 mb-6">Percentage segment of client conversion statuses.</p>
                  
                  <div className="h-64 flex items-center justify-center">
                    {statusChartData.length === 0 ? (
                      <div className="text-slate-400 text-sm">No analysis metrics compiled</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusChartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={4}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          >
                            {statusChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              background: darkMode ? "#1e293b" : "#ffffff", 
                              borderColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
                              borderRadius: '8px'
                            }} 
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Sources breakdown card */}
                <div className={`rounded-2xl p-6 ${darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"} border`}>
                  <h3 className="text-lg font-bold mb-2">Lead Channel Distribution</h3>
                  <p className="text-xs text-slate-400 mb-6">Performance segmentation across marketing and entry channels.</p>
                  
                  <div className="h-64 flex items-center justify-center">
                    {leads.length === 0 ? (
                      <div className="text-slate-400 text-sm">No channel metrics compiled</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={Object.keys(leads.reduce((acc, lead) => {
                              const s = lead.source || "Unknown";
                              acc[s] = (acc[s] || 0) + 1;
                              return acc;
                            }, {})).map((source) => ({
                              name: source,
                              value: leads.filter(l => l.source === source).length
                            }))}
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            fill="#8b5cf6"
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          >
                            {["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b"].map((color, index) => (
                              <Cell key={`cell-${index}`} fill={color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              background: darkMode ? "#1e293b" : "#ffffff", 
                              borderColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
                              borderRadius: '8px'
                            }} 
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Timeline full size line chart */}
                <div className={`lg:col-span-2 rounded-2xl p-6 ${darkMode ? "glass-card-dark" : "glass-card-light shadow-sm"} border`}>
                  <h3 className="text-lg font-bold mb-2">Client Enrollment Timeline</h3>
                  <p className="text-xs text-slate-400 mb-6">Aggregated client metrics over the timeline.</p>
                  
                  <div className="h-72">
                    {timelineData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                        No enrollment records registered
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={timelineData}>
                          <defs>
                            <linearGradient id="colorLeadsFull" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                          <XAxis dataKey="date" stroke={darkMode ? "#94a3b8" : "#64748b"} tickLine={false} />
                          <YAxis stroke={darkMode ? "#94a3b8" : "#64748b"} tickLine={false} allowDecimals={false} />
                          <Tooltip 
                            contentStyle={{ 
                              background: darkMode ? "#1e293b" : "#ffffff", 
                              borderColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
                              borderRadius: '8px'
                            }} 
                          />
                          <Area type="monotone" dataKey="Leads" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorLeadsFull)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

        </main>

      </div>

      {/* Add Lead slide-out / modal overlay */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop blur */}
          <div
            onClick={() => setShowAddModal(false)}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
          ></div>
          
          {/* Modal box */}
          <div className={`w-full max-w-lg rounded-2xl p-6 relative z-10 border transition-all duration-300 transform scale-100 ${
            darkMode ? "glass-panel-dark border-white/10" : "glass-panel-light border-slate-200 bg-white"
          } shadow-2xl`}>
            
            {/* Close Button */}
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/10 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                Add New Lead Record
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Enter details to register a client into the database.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Client Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1.5">
                  Client Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter client's full name"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                      darkMode ? "glass-input-dark" : "glass-input-light"
                    }`}
                    required
                  />
                </div>
              </div>

              {/* Phone number */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1.5">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Phone className="w-4 h-4" />
                  </span>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Enter 10-digit mobile number"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                      darkMode ? "glass-input-dark" : "glass-input-light"
                    }`}
                    required
                  />
                </div>
              </div>

              {/* Entry Channel Source */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1.5">
                  Lead Entry Source <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer ${
                      darkMode ? "glass-input-dark" : "glass-input-light text-slate-800"
                    }`}
                    required
                  >
                    <option value="" className="bg-slate-900 text-slate-400">Select Entry Source</option>
                    <option value="Call" className="bg-slate-900 text-white">Call Channel</option>
                    <option value="WhatsApp" className="bg-slate-900 text-white">WhatsApp Message</option>
                    <option value="Field" className="bg-slate-900 text-white">Field Visit / Meetup</option>
                  </select>
                </div>
              </div>

              {/* Custom Notes */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1.5">
                  Internal Notes
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Record discussions, interests, or follow-up timelines..."
                  rows="3"
                  className={`w-full px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                    darkMode ? "glass-input-dark" : "glass-input-light"
                  }`}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-200/50 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 border border-slate-200/50 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/5 py-2.5 px-4 rounded-xl font-semibold text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-semibold py-2.5 px-4 rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/35 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 cursor-pointer text-sm flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Save Record
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default Dashboard;
