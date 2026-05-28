import { useState } from "react";
import axios from "axios";
import { User, Lock, LogIn, UserPlus, Eye, EyeOff, Sparkles, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({
    username: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!form.username.trim() || !form.password.trim()) {
      toast.error("Please fill in all fields");
      return false;
    }
    if (form.password.length < 4) {
      toast.error("Password must be at least 4 characters long");
      return false;
    }
    return true;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const toastId = toast.loading("Logging you in...");
    try {
      const res = await axios.post("http://127.0.0.1:5000/login", form);
      localStorage.setItem("token", res.data.token);
      toast.success("Welcome back!", { id: toastId });
      setTimeout(() => {
        window.location.href = "/";
      }, 800);
    } catch (error) {
      const message = error.response?.data?.error || "Login failed. Check your credentials.";
      toast.error(message, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const toastId = toast.loading("Creating your account...");
    try {
      await axios.post("http://127.0.0.1:5000/register", form);
      toast.success("Registration successful! You can now log in.", { id: toastId });
      setIsLogin(true);
    } catch (error) {
      const message = error.response?.data?.error || "Registration failed. Try a different username.";
      toast.error(message, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden gradient-bg-animated px-4 py-12">
      
      {/* Background Decorative Blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-violet-600/20 blur-[100px] pointer-events-none animate-float"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-indigo-600/20 blur-[120px] pointer-events-none animate-float" style={{ animationDelay: '-3s' }}></div>

      {/* Main Container */}
      <div className="w-full max-w-md glass-panel-dark rounded-2xl shadow-2xl p-8 relative z-10 border border-white/10 transition-all duration-300">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-3 animate-pulse">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-slate-100 to-violet-200">
            ApexLeads
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Enterprise Lead Management Portal
          </p>
        </div>

        {/* Dynamic Tab Switcher */}
        <div className="flex bg-slate-900/60 p-1.5 rounded-xl mb-8 border border-white/5">
          <button
            type="button"
            onClick={() => {
              setIsLogin(true);
              setForm({ username: "", password: "" });
            }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
              isLogin
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLogin(false);
              setForm({ username: "", password: "" });
            }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
              !isLogin
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Register
          </button>
        </div>

        {/* Authentication Form */}
        <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-6">
          {/* Username Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-2">
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 rounded-xl glass-input-dark focus:ring-2 focus:ring-indigo-500/20 text-sm"
                placeholder="Enter your username"
                required
                autoComplete="username"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-2">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleInputChange}
                className="w-full pl-10 pr-10 py-3 rounded-xl glass-input-dark focus:ring-2 focus:ring-indigo-500/20 text-sm"
                placeholder="••••••••"
                required
                autoComplete={isLogin ? "current-password" : "new-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/35 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 group cursor-pointer"
          >
            {isLogin ? (
              <>
                <span>Sign In to Dashboard</span>
                <LogIn className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </>
            ) : (
              <>
                <span>Create Account</span>
                <Sparkles className="w-4 h-4 transition-transform group-hover:rotate-12" />
              </>
            )}
          </button>
        </form>

        {/* Footer Info */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center text-xs text-slate-500">
          Secure encrypted dashboard access.
        </div>
      </div>
    </div>
  );
}

export default Login;
