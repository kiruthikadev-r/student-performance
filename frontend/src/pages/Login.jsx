import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Users, LineChart, LifeBuoy, Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ROLE_HOME = { admin: "/admin", faculty: "/faculty", student: "/student" };

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(ROLE_HOME[user.role] || "/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden md:flex flex-col justify-center flex-1 px-16 text-white bg-gradient-to-br from-brand-700 via-brand-500 to-accent-500">
        <div className="flex items-center gap-2 mb-8">
          <GraduationCap size={28} />
          <span className="text-xl font-extrabold">EduPredict</span>
        </div>
        <h1 className="text-4xl font-extrabold leading-tight max-w-lg">
          Machine Learning-Based Student Performance Prediction
        </h1>
        <p className="mt-4 max-w-md text-white/90">
          Analyze academic and behavioral data, predict performance, and identify students who need
          early academic support — for administrators, faculty, and students.
        </p>
        <div className="mt-10 space-y-3">
          {[
            [Users, "Manage students, faculty and courses in one place"],
            [LineChart, "Train and compare machine learning models"],
            [LifeBuoy, "Spot students who need academic support early"],
          ].map(([Icon, text], i) => (
            <div key={i} className="flex items-center gap-3">
              <Icon size={18} />
              <span className="text-sm">{text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="card w-full max-w-md p-8">
          <h2 className="text-2xl font-bold text-slate-800">Welcome back</h2>
          <p className="text-sm text-slate-500 mt-1 mb-6">Sign in to your EduPredict account.</p>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2.5 mb-4">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"} required className="input pr-10"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" onClick={() => setShowPassword((s) => !s)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
