import { useEffect, useState } from "react";
import api from "../services/api";

// Shared reference-data fetch (departments/courses/faculty) used by every
// admin/faculty page that needs these dropdowns — avoids every page
// re-implementing the same three GET calls.
export default function useLookups({ departments = true, courses = true, faculty = false } = {}) {
  const [data, setData] = useState({ departments: [], courses: [], faculty: [], loading: true });

  useEffect(() => {
    Promise.all([
      departments ? api.get("/departments") : Promise.resolve({ data: { departments: [] } }),
      courses ? api.get("/courses") : Promise.resolve({ data: { courses: [] } }),
      faculty ? api.get("/faculty") : Promise.resolve({ data: { faculty: [] } }),
    ]).then(([d, c, f]) => {
      setData({ departments: d.data.departments, courses: c.data.courses, faculty: f.data.faculty, loading: false });
    }).catch(() => setData((s) => ({ ...s, loading: false })));
  }, []);

  return data;
}
