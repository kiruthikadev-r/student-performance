import { useEffect, useState } from "react";
import {
  ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import api from "../../services/api";
import useLookups from "../../hooks/useLookups";
import EmptyState from "../../components/EmptyState";

const CATEGORY_COLORS = { Excellent: "#1a9c6b", Good: "#1554b3", Average: "#e6a23c", "Needs Improvement": "#d64545" };

export default function Analytics() {
  const { departments, courses } = useLookups();
  const [filters, setFilters] = useState({ department: "", course: "", semester: "", academicYear: "", section: "" });
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/analytics", { params: filters }).then((res) => setData(res.data)).catch(() => {});
  }, [filters]);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Analytics</h2>

      <div className="card p-4 flex flex-wrap gap-3">
        <select className="input w-auto" value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value })}>
          <option value="">All Departments</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input w-auto" value={filters.course} onChange={(e) => setFilters({ ...filters, course: e.target.value })}>
          <option value="">All Courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-auto" value={filters.semester} onChange={(e) => setFilters({ ...filters, semester: e.target.value })}>
          <option value="">All Semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
        </select>
        <input className="input w-auto" placeholder="Academic Year" value={filters.academicYear} onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })} />
        <input className="input w-auto" placeholder="Section" value={filters.section} onChange={(e) => setFilters({ ...filters, section: e.target.value })} />
      </div>

      {!data ? null : data.finalizedRecords === 0 ? <EmptyState message="No finalized academic records match these filters yet" /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="Attendance vs Final Marks">
            <ResponsiveContainer width="100%" height={260}>
              <ScatterChart><CartesianGrid /><XAxis dataKey="x" name="Attendance %" /><YAxis dataKey="y" name="Final Marks" /><Tooltip cursor={{ strokeDasharray: "3 3" }} /><Scatter data={data.scatter.attendanceVsFinal} fill="#cd1c18" /></ScatterChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Internal Marks vs Final Marks">
            <ResponsiveContainer width="100%" height={260}>
              <ScatterChart><CartesianGrid /><XAxis dataKey="x" name="Internal" /><YAxis dataKey="y" name="Final Marks" /><Tooltip cursor={{ strokeDasharray: "3 3" }} /><Scatter data={data.scatter.internalVsFinal} fill="#ffa896" /></ScatterChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Study Hours vs Performance">
            <ResponsiveContainer width="100%" height={260}>
              <ScatterChart><CartesianGrid /><XAxis dataKey="x" name="Study Hours" /><YAxis dataKey="y" name="Final Marks" /><Tooltip cursor={{ strokeDasharray: "3 3" }} /><Scatter data={data.scatter.studyHoursVsFinal} fill="#e6a23c" /></ScatterChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Assignment Completion vs Marks">
            <ResponsiveContainer width="100%" height={260}>
              <ScatterChart><CartesianGrid /><XAxis dataKey="x" name="Completion %" /><YAxis dataKey="y" name="Final Marks" /><Tooltip cursor={{ strokeDasharray: "3 3" }} /><Scatter data={data.scatter.assignmentCompletionVsFinal} fill="#1a9c6b" /></ScatterChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Department-wise Performance">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.departmentWise}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="department" /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="averageMarks" fill="#cd1c18" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Semester-wise Performance">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.semesterWise}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="semester" tickFormatter={(v) => `Sem ${v}`} /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="averageMarks" fill="#ffa896" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Grade Distribution">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.gradeDistribution}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="grade" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#1a9c6b" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Performance Category Distribution">
            <p className="text-xs text-slate-400 -mt-1 mb-2">
              Based on {data.finalizedRecords} of {data.totalRecords} academic records that have a final exam
              mark entered{data.totalRecords > data.finalizedRecords ? ` — ${data.totalRecords - data.finalizedRecords} still pending aren't counted here` : ""}.
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={data.performanceDistribution} dataKey="count" nameKey="category" innerRadius={50} outerRadius={85} paddingAngle={2}>
                  {data.performanceDistribution.map((d, i) => <Cell key={i} fill={CATEGORY_COLORS[d.category]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Monthly Performance Trend" wide>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.monthlyTrend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis domain={[0, 100]} /><Tooltip /><Line type="monotone" dataKey="averageMarks" stroke="#cd1c18" strokeWidth={2} /></LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </div>
  );
}

function ChartCard({ title, children, wide }) {
  return (
    <div className={`card p-5 ${wide ? "lg:col-span-2" : ""}`}>
      <p className="font-semibold text-slate-800 mb-2">{title}</p>
      {children}
    </div>
  );
}
