import { useState } from "react";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import api from "../../services/api";
import useLookups from "../../hooks/useLookups";
import StudentPicker from "../../components/StudentPicker";
import { downloadStudentReportPdf } from "../../utils/studentReportPdf";
import { downloadReportExcel, downloadReportPdf } from "../../utils/reportExport";
import { useSnackbar } from "../../context/SnackbarContext";

async function downloadCSV(url, params, filename) {
  const res = await api.get(url, { params, responseType: "blob" });
  const link = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = link;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(link);
}

// Excel/PDF both need the raw rows rather than a blob — re-fetch the same
// endpoint with ?format=json (same filters, same backend handler, no row
// logic duplicated client-side) and hand the result to the matching builder.
async function downloadExcelOrPdf(url, params, filename, kind) {
  const { data } = await api.get(url, { params: { ...params, format: "json" } });
  if (kind === "excel") downloadReportExcel(data.rows, data.fields, filename, data.title);
  else downloadReportPdf(data.rows, data.fields, filename, data.title);
}

export default function Reports() {
  const { show } = useSnackbar();
  const { departments, courses } = useLookups();
  const [classFilters, setClassFilters] = useState({ department: "", course: "", semester: "", section: "" });
  const [semester, setSemester] = useState(1);
  const [student, setStudent] = useState(null);

  async function handleStudentReport() {
    if (!student) return show("Select a student first", "error");
    const { data } = await api.get(`/reports/student/${student.id}/data`);
    downloadStudentReportPdf(data);
  }

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Reports</h2>

      <ReportCard title="Individual Student Performance Report" subtitle="PDF — generated client-side">
        <StudentPicker value={student?.id} onChange={setStudent} />
        <button className="btn-primary mt-3" onClick={handleStudentReport}><FileText size={16} /> Download PDF</button>
      </ReportCard>

      <ReportCard title="Class-wise Performance Report" subtitle="CSV / Excel / PDF">
        <div className="flex flex-wrap gap-3 items-center">
          <select className="input w-auto" value={classFilters.department} onChange={(e) => setClassFilters({ ...classFilters, department: e.target.value })}>
            <option value="">All Departments</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="input w-auto" value={classFilters.course} onChange={(e) => setClassFilters({ ...classFilters, course: e.target.value })}>
            <option value="">All Courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input w-auto" value={classFilters.semester} onChange={(e) => setClassFilters({ ...classFilters, semester: e.target.value })}>
            <option value="">All Semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
          <input className="input w-auto" placeholder="Section" value={classFilters.section} onChange={(e) => setClassFilters({ ...classFilters, section: e.target.value })} />
          <button className="btn-secondary" onClick={() => downloadCSV("/reports/class", classFilters, "class-wise-report.csv")}><Download size={16} /> CSV</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/class", classFilters, "class-wise-report.xlsx", "excel")}><FileSpreadsheet size={16} /> Excel</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/class", classFilters, "class-wise-report.pdf", "pdf")}><FileText size={16} /> PDF</button>
        </div>
      </ReportCard>

      <ReportCard title="Department-wise Performance Report" subtitle="CSV / Excel / PDF">
        <div className="flex flex-wrap gap-3 items-center">
          <button className="btn-secondary" onClick={() => downloadCSV("/reports/department", {}, "department-wise-report.csv")}><Download size={16} /> CSV</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/department", {}, "department-wise-report.xlsx", "excel")}><FileSpreadsheet size={16} /> Excel</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/department", {}, "department-wise-report.pdf", "pdf")}><FileText size={16} /> PDF</button>
        </div>
      </ReportCard>

      <ReportCard title="Academic Risk Indicator Report" subtitle="CSV / Excel / PDF">
        <div className="flex flex-wrap gap-3 items-center">
          <button className="btn-secondary" onClick={() => downloadCSV("/reports/risk", {}, "academic-risk-report.csv")}><Download size={16} /> CSV</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/risk", {}, "academic-risk-report.xlsx", "excel")}><FileSpreadsheet size={16} /> Excel</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/risk", {}, "academic-risk-report.pdf", "pdf")}><FileText size={16} /> PDF</button>
        </div>
      </ReportCard>

      <ReportCard title="Machine Learning Model Comparison Report" subtitle="CSV / Excel / PDF — based on the currently active trained model">
        <div className="flex flex-wrap gap-3 items-center">
          <button className="btn-secondary" onClick={() => downloadCSV("/reports/model-comparison", {}, "model-comparison-report.csv")}><Download size={16} /> CSV</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/model-comparison", {}, "model-comparison-report.xlsx", "excel")}><FileSpreadsheet size={16} /> Excel</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/model-comparison", {}, "model-comparison-report.pdf", "pdf")}><FileText size={16} /> PDF</button>
        </div>
      </ReportCard>

      <ReportCard title="Semester-wise Performance Report" subtitle="CSV / Excel / PDF">
        <div className="flex flex-wrap gap-3 items-center">
          <select className="input w-auto" value={semester} onChange={(e) => setSemester(e.target.value)}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
          <button className="btn-secondary" onClick={() => downloadCSV("/reports/semester", { semester }, `semester-${semester}-report.csv`)}><Download size={16} /> CSV</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/semester", { semester }, `semester-${semester}-report.xlsx`, "excel")}><FileSpreadsheet size={16} /> Excel</button>
          <button className="btn-secondary" onClick={() => downloadExcelOrPdf("/reports/semester", { semester }, `semester-${semester}-report.pdf`, "pdf")}><FileText size={16} /> PDF</button>
        </div>
      </ReportCard>
    </div>
  );
}

function ReportCard({ title, subtitle, children }) {
  return (
    <div className="card p-5">
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="text-xs text-slate-400 mb-3">{subtitle}</p>
      {children}
    </div>
  );
}
