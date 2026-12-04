import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import * as taskApi from "@/services/taskService";
import * as empApi from "@/services/employeeService";
import { useAuth } from "@/context/AuthContext";

// Tasks and employees are saved in MongoDB Atlas through our Express server.
const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export function DataProvider({ children }) {
  const { user, isAdmin } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const timer = useRef();

  const notify = useCallback((msg) => {
    setNotice(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3500);
  }, []);

  const load = useCallback(async () => {
    setLoading(true); setLoadError("");
    try {
      const [t, e] = await Promise.all([taskApi.fetchTasks(), empApi.fetchEmployees()]);
      setTasks(t); setEmployees(e);
    } catch (err) { setLoadError(err.friendlyMessage || err.message); }
    finally { setLoading(false); }
  }, []);
  // Load data after login, and clear it after logout
  useEffect(() => {
    if (user) load();
    else { setTasks([]); setEmployees([]); setLoading(false); setLoadError(""); }
  }, [user?.id, load]); // eslint-disable-line react-hooks/exhaustive-deps

  // Each action talks to the database first, then updates the screen.
  // If the server says no (for example a duplicate email), the error is thrown to the page.
  // `pic` is { file, removed } from the picture picker (optional)
  const addTask = async (task, pic = {}) => { const data = await taskApi.createTask(task, pic.file); setTasks((l) => [data, ...l]); };
  const updateTask = async (id, patch, pic = {}) => { const data = await taskApi.updateTask(id, patch, pic.file, pic.removed); setTasks((l) => l.map((t) => (t.id === id ? data : t))); };
  const replaceTask = (task) => setTasks((l) => l.map((t) => (t.id === task.id ? task : t))); // used by the AI summary
  const deleteTask = async (id) => { await taskApi.deleteTask(id); setTasks((l) => l.filter((t) => t.id !== id)); };

  const addEmployee = async (emp, pic = {}) => { const data = await empApi.createEmployee(emp, pic.file); setEmployees((l) => [...l, data]); };
  const updateEmployee = async (id, patch, pic = {}) => { const data = await empApi.updateEmployee(id, patch, pic.file, pic.removed); setEmployees((l) => l.map((e) => (e.id === id ? data : e))); };
  const deleteEmployee = async (id) => { await empApi.deleteEmployee(id); setEmployees((l) => l.filter((e) => e.id !== id)); };
  const importEmployees = async (list) => {
    const { added } = await empApi.bulkCreateEmployees(list);
    if (added) await load();
    return added;
  };

  const resetAll = async () => { await empApi.resetSampleData(); await load(); };

  // Admins can change every task. Members only the ones they created.
  const canEditTask = (task) => isAdmin || task.createdBy === user?.id;
  const employeeName = (id) => employees.find((e) => e.id === id)?.name ?? "Unassigned";

  return (
    <DataContext.Provider value={{ tasks, employees, loading, loadError, reload: load, notice, notify, addTask, updateTask, deleteTask, addEmployee, updateEmployee, deleteEmployee, importEmployees, resetAll, employeeName, canEditTask, replaceTask }}>
      {children}
    </DataContext.Provider>
  );
}
