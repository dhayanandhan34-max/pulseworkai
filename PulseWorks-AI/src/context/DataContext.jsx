import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import * as taskApi from "@/services/taskService";
import * as empApi from "@/services/employeeService";
import * as userApi from "@/services/userService";
import * as projectApi from "@/services/projectService";
import { useAuth } from "@/context/AuthContext";

// Tasks and employees are saved in MongoDB Atlas through our Express server.
const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export function DataProvider({ children }) {
  const { user, isAdmin, isManager } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]); // the "directory" page (people list)
  const [people, setPeople] = useState([]);         // real accounts: who tasks can be given to
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const timer = useRef();

  const notify = useCallback((msg) => {
    setNotice(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3500);
  }, []);

  // silent = true reloads in the background (used when a live update arrives) without the "Loading" flash
  const load = useCallback(async (silent = false) => {
    if (!silent) { setLoading(true); setLoadError(""); }
    try {
      const [t, e, p, pr] = await Promise.all([taskApi.fetchTasks(), empApi.fetchEmployees(), userApi.fetchDirectory(), projectApi.fetchProjects()]);
      setTasks(t); setEmployees(e); setPeople(p); setProjects(pr);
    } catch (err) { if (!silent) setLoadError(err.friendlyMessage || err.message); }
    finally { if (!silent) setLoading(false); }
  }, []);
  // Load data after login, and clear it after logout
  useEffect(() => {
    if (user) load();
    else { setTasks([]); setEmployees([]); setPeople([]); setProjects([]); setLoading(false); setLoadError(""); }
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
  // Admin: everything. Manager: tasks they created. Employee: only the status of tasks given to them.
  const canEditTask = (task) => isAdmin || (isManager && task.createdBy === user?.id) || (isManager && projects.find((p) => p.id === task.project)?.manager?.id === user?.id);
  const canChangeStatus = (task) => canEditTask(task) || task.assigneeId === user?.id;
  const canDeleteTask = () => isAdmin;
  const employeeName = (id) => people.find((e) => e.id === id)?.fullName ?? "Unassigned";
  const projectName = (id) => projects.find((p) => p.id === id)?.name ?? "";

  return (
    <DataContext.Provider value={{ tasks, employees, people, projects, projectName, canChangeStatus, canDeleteTask, loading, loadError, reload: load, reloadQuiet: () => load(true), notice, notify, addTask, updateTask, deleteTask, addEmployee, updateEmployee, deleteEmployee, importEmployees, resetAll, employeeName, canEditTask, replaceTask }}>
      {children}
    </DataContext.Provider>
  );
}
