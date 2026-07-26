import React, { createContext, useContext, useEffect, useState } from 'react';
import { initialPortfolioData } from '../data/initialData';
import { fetchPortfolioFromSupabase, savePortfolioToSupabase } from '../lib/supabase';
import {
  AboutData,
  CertificationItem,
  CustomSection,
  EducationItem,
  EmergingTechItem,
  InternshipItem,
  PortfolioData,
  ProfileInfo,
  ProjectItem,
  PublicationItem,
  SectionVisibilityMap,
  SkillCategory,
  TestimonialItem,
} from '../types/portfolio';

interface PortfolioContextType {
  data: PortfolioData;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isAdminLoggedIn: boolean;
  loginAdmin: (user: string, pass: string) => Promise<boolean>;
  logoutAdmin: () => void;
  adminCredentials: { username: string; pass: string };
  updateAdminCredentials: (user: string, pass: string) => Promise<void>;
  showAdminModal: boolean;
  setShowAdminModal: (show: boolean) => void;
  showAdminDrawer: boolean;
  setShowAdminDrawer: (show: boolean) => void;

  // Supabase sync status
  supabaseStatus: 'idle' | 'syncing' | 'synced' | 'error';
  supabaseMsg: string;
  syncToSupabaseNow: () => Promise<boolean>;
  loadFromSupabaseNow: () => Promise<boolean>;

  // Backend API sync status
  backendStatus: 'idle' | 'syncing' | 'synced' | 'error';
  backendMsg: string;
  syncToBackendNow: () => Promise<boolean>;
  loadFromBackendNow: () => Promise<boolean>;

  // Active Resume Viewer Modal
  showResumeModal: boolean;
  setShowResumeModal: (show: boolean) => void;

  // Active Project Case Study Modal
  selectedProject: ProjectItem | null;
  setSelectedProject: (proj: ProjectItem | null) => void;

  // Active Cert Modal
  selectedCert: CertificationItem | null;
  setSelectedCert: (cert: CertificationItem | null) => void;

  // CRUD Dispatchers
  updateProfile: (profile: Partial<ProfileInfo>) => void;
  updateAbout: (about: Partial<AboutData>) => void;
  setAccentTheme: (accent: 'amber' | 'emerald' | 'blue' | 'purple' | 'crimson') => void;

  // Education CRUD
  addEducation: (item: Omit<EducationItem, 'id'>) => void;
  updateEducation: (id: string, item: Partial<EducationItem>) => void;
  deleteEducation: (id: string) => void;

  // Skills CRUD
  addSkillCategory: (cat: Omit<SkillCategory, 'id'>) => void;
  updateSkillCategory: (id: string, cat: Partial<SkillCategory>) => void;
  deleteSkillCategory: (id: string) => void;

  // Emerging Tech CRUD
  addEmergingTech: (item: Omit<EmergingTechItem, 'id'>) => void;
  updateEmergingTech: (id: string, item: Partial<EmergingTechItem>) => void;
  deleteEmergingTech: (id: string) => void;

  // Projects CRUD
  addProject: (proj: Omit<ProjectItem, 'id'>) => void;
  updateProject: (id: string, proj: Partial<ProjectItem>) => void;
  deleteProject: (id: string) => void;

  // Publications CRUD
  addPublication: (pub: Omit<PublicationItem, 'id'>) => void;
  updatePublication: (id: string, pub: Partial<PublicationItem>) => void;
  deletePublication: (id: string) => void;

  // Testimonials CRUD
  addTestimonial: (test: Omit<TestimonialItem, 'id'>) => void;
  updateTestimonial: (id: string, test: Partial<TestimonialItem>) => void;
  deleteTestimonial: (id: string) => void;

  // Certifications CRUD
  addCertification: (cert: Omit<CertificationItem, 'id'>) => void;
  updateCertification: (id: string, cert: Partial<CertificationItem>) => void;
  deleteCertification: (id: string) => void;

  // Internships CRUD
  addInternship: (item: Omit<InternshipItem, 'id'>) => void;
  updateInternship: (id: string, item: Partial<InternshipItem>) => void;
  deleteInternship: (id: string) => void;

  // Custom Sections CRUD
  addCustomSection: (sec: Omit<CustomSection, 'id'>) => void;
  updateCustomSection: (id: string, sec: Partial<CustomSection>) => void;
  deleteCustomSection: (id: string) => void;

  // Section Visibility
  toggleSectionVisibility: (sectionKey: keyof SectionVisibilityMap) => void;

  // Utils
  resetToDefaults: () => void;
  exportJSON: () => void;
  importJSON: (jsonString: string) => boolean;
}

const LOCAL_STORAGE_KEY = 'sanaullah_portfolio_data_v2';
const THEME_STORAGE_KEY = 'sanaullah_theme_v2';
const ADMIN_SESSION_KEY = 'sanaullah_admin_session_v2';
const ADMIN_CREDS_KEY = 'sanaullah_admin_creds_v3';

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PortfolioData>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...initialPortfolioData,
          ...parsed,
          profile: { ...initialPortfolioData.profile, ...(parsed.profile || {}) },
          about: { ...initialPortfolioData.about, ...(parsed.about || {}) },
          publications: parsed.publications || initialPortfolioData.publications,
          testimonials: parsed.testimonials || initialPortfolioData.testimonials,
          customSections: parsed.customSections || initialPortfolioData.customSections,
          sectionVisibility: {
            ...initialPortfolioData.sectionVisibility,
            ...(parsed.sectionVisibility || {}),
          },
        };
      }
    } catch (err) {
      console.error('Failed to load local storage portfolio data:', err);
    }
    return initialPortfolioData;
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    } catch (e) {
      // ignore
    }
    return 'light'; // Default is light theme as requested!
  });

  // Sync theme and portfolio accent theme with document.documentElement class list (dark mode exclusive)
  useEffect(() => {
    const root = document.documentElement;
    // Clear all existing theme classes
    root.classList.remove('theme-amber', 'theme-emerald', 'theme-blue', 'theme-purple', 'theme-violet', 'theme-crimson');

    if (theme === 'dark') {
      root.classList.add('dark');
      const accent = data.accentTheme || 'amber';
      root.classList.add(`theme-${accent}`);
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (e) {
      // ignore
    }
  }, [theme, data.accentTheme]);

  // Supabase sync states
  const [supabaseStatus, setSupabaseStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [supabaseMsg, setSupabaseMsg] = useState<string>('Supabase connected');

  // Backend API sync states
  const [backendStatus, setBackendStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [backendMsg, setBackendMsg] = useState<string>('Backend server connecting...');

  // Sync to Express backend /api/portfolio
  async function syncToBackend(portfolioData: PortfolioData): Promise<boolean> {
    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(portfolioData),
      });
      const json = await res.json();
      return !!json.success;
    } catch (err) {
      console.warn('Backend portfolio sync skipped (server may be starting):', err);
      return false;
    }
  }

  // Load from Express backend /api/portfolio
  async function loadFromBackend(): Promise<PortfolioData | null> {
    try {
      const res = await fetch('/api/portfolio');
      const json = await res.json();
      if (json.success && json.data && json.data.profile) {
        return json.data as PortfolioData;
      }
      return null;
    } catch (err) {
      console.warn('Backend portfolio load skipped:', err);
      return null;
    }
  }

  // Check backend health
  async function pingBackend(): Promise<boolean> {
    try {
      const res = await fetch('/api/health');
      const json = await res.json();
      return json.status === 'ok';
    } catch {
      return false;
    }
  }

  // Load from Supabase on mount, then sync with backend
  useEffect(() => {
    async function loadInitialData() {
      const backendAlive = await pingBackend();
      if (backendAlive) {
        setBackendStatus('synced');
        setBackendMsg('Backend Express server linked & healthy');
      } else {
        setBackendStatus('error');
        setBackendMsg('Backend server not reachable (local-only mode)');
      }

      // 1) Priority: Supabase DB first
      setSupabaseStatus('syncing');
      setSupabaseMsg('Connecting to Supabase database...');
      const dbData = await fetchPortfolioFromSupabase();
      if (dbData && dbData.profile) {
        setData(dbData);
        setSupabaseStatus('synced');
        setSupabaseMsg('Loaded latest portfolio data from Supabase DB');
        // Also push Supabase data up to backend server memory
        if (backendAlive) {
          setBackendStatus('syncing');
          setBackendMsg('Syncing DB snapshot to backend memory...');
          const ok = await syncToBackend(dbData);
          setBackendStatus(ok ? 'synced' : 'error');
          setBackendMsg(ok ? 'Backend memory synced with Supabase data' : 'Failed to sync DB -> backend');
        }
        return;
      }

      // 2) Fallback: try backend server memory
      if (backendAlive) {
        setBackendStatus('syncing');
        setBackendMsg('Fetching from backend server memory...');
        const serverData = await loadFromBackend();
        if (serverData) {
          setData(serverData);
          setBackendStatus('synced');
          setBackendMsg('Loaded portfolio from backend server memory');
          setSupabaseStatus('idle');
          setSupabaseMsg('Supabase ready (no row yet, local/server active)');
          return;
        }
      }

      // 3) Final fallback: initialData + localStorage
      setSupabaseStatus('idle');
      setSupabaseMsg('Supabase ready (local cache active)');
      if (backendAlive) {
        setBackendStatus('syncing');
        setBackendMsg('Uploading local initial data to backend...');
        // Get the current data state (already initialized to localStorage/initialData)
        const ok = await syncToBackend(initialPortfolioData);
        setBackendStatus(ok ? 'synced' : 'error');
        setBackendMsg(ok ? 'Initial data synced to backend memory' : 'Backend initial sync failed');
      }
    }
    loadInitialData();
  }, []);

  // Sync data with localStorage, Supabase, and Backend on changes
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to persist portfolio data:', err);
    }

    // Debounced async sync to Supabase + Backend
    const timer = setTimeout(async () => {
      // Supabase sync
      setSupabaseStatus('syncing');
      setSupabaseMsg('Saving changes to Supabase DB...');
      const sbOk = await savePortfolioToSupabase(data);
      if (sbOk) {
        setSupabaseStatus('synced');
        setSupabaseMsg('All CRUD changes synced to Supabase database');
      } else {
        setSupabaseStatus('error');
        setSupabaseMsg('Failed to sync to Supabase (check table structure or permissions)');
      }

      // Backend sync
      setBackendStatus('syncing');
      setBackendMsg('Syncing to Express backend /api/portfolio...');
      const beOk = await syncToBackend(data);
      if (beOk) {
        setBackendStatus('synced');
        setBackendMsg('Portfolio data saved to backend server memory');
      } else {
        setBackendStatus('error');
        setBackendMsg('Backend sync skipped (offline or initializing)');
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [data]);

  const syncToSupabaseNow = async (): Promise<boolean> => {
    setSupabaseStatus('syncing');
    setSupabaseMsg('Manual sync to Supabase initiated...');
    const ok = await savePortfolioToSupabase(data);
    if (ok) {
      setSupabaseStatus('synced');
      setSupabaseMsg('Successfully saved portfolio to Supabase DB');
      return true;
    } else {
      setSupabaseStatus('error');
      setSupabaseMsg('Sync error: Check Supabase table portfolio_store');
      return false;
    }
  };

  const loadFromSupabaseNow = async (): Promise<boolean> => {
    setSupabaseStatus('syncing');
    setSupabaseMsg('Fetching latest from Supabase DB...');
    const dbData = await fetchPortfolioFromSupabase();
    if (dbData && dbData.profile) {
      setData(dbData);
      setSupabaseStatus('synced');
      setSupabaseMsg('Fetched fresh portfolio data from Supabase DB');
      // Also sync to backend after pulling from DB
      setBackendStatus('syncing');
      setBackendMsg('Syncing newly-loaded DB data to backend...');
      const beOk = await syncToBackend(dbData);
      setBackendStatus(beOk ? 'synced' : 'error');
      setBackendMsg(beOk ? 'DB data also synced to backend memory' : 'DB loaded but backend sync failed');
      return true;
    } else {
      setSupabaseStatus('error');
      setSupabaseMsg('No existing portfolio found in Supabase DB');
      return false;
    }
  };

  const syncToBackendNow = async (): Promise<boolean> => {
    setBackendStatus('syncing');
    setBackendMsg('Manual sync to backend /api/portfolio...');
    const ok = await syncToBackend(data);
    if (ok) {
      setBackendStatus('synced');
      setBackendMsg('Portfolio saved to backend server memory successfully');
      return true;
    } else {
      setBackendStatus('error');
      setBackendMsg('Could not reach backend /api/portfolio');
      return false;
    }
  };

  const loadFromBackendNow = async (): Promise<boolean> => {
    setBackendStatus('syncing');
    setBackendMsg('Fetching latest from backend memory...');
    const serverData = await loadFromBackend();
    if (serverData) {
      setData(serverData);
      setBackendStatus('synced');
      setBackendMsg('Loaded fresh portfolio from backend server memory');
      return true;
    } else {
      setBackendStatus('error');
      setBackendMsg('Backend has no portfolio data to load');
      return false;
    }
  };

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  });

  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [showAdminDrawer, setShowAdminDrawer] = useState<boolean>(false);
  const [showResumeModal, setShowResumeModal] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedCert, setSelectedCert] = useState<CertificationItem | null>(null);

  const [adminCredentials, setAdminCredentials] = useState<{ username: string; pass: string }>(() => {
    try {
      const savedCreds = localStorage.getItem(ADMIN_CREDS_KEY);
      if (savedCreds) {
        return JSON.parse(savedCreds);
      }
    } catch (e) {
      // ignore
    }
    return { username: 'admin_portfolio', pass: 'Portfolio@2026!Secure' };
  });

  const updateAdminCredentials = async (username: string, pass: string) => {
    const trimmedUser = username.trim();
    const trimmedPass = pass.trim();
    const updated = { username: trimmedUser, pass: trimmedPass };

    try {
      const res = await fetch('/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentUsername: adminCredentials.username,
          currentPassword: adminCredentials.pass,
          newUsername: trimmedUser,
          newPassword: trimmedPass,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        console.warn('Backend credential update warning:', json.error);
      }
    } catch (err) {
      console.warn('Backend credential update unavailable, saving locally only:', err);
    }

    setAdminCredentials(updated);
    localStorage.setItem(ADMIN_CREDS_KEY, JSON.stringify(updated));
  };

  const loginAdmin = async (user: string, pass: string): Promise<boolean> => {
    const trimmedUser = user.trim();
    const trimmedPass = pass.trim();
    let backendVerified = false;

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password: trimmedPass }),
      });
      const json = await res.json();
      if (json.success) {
        backendVerified = true;
        if (json.username && json.username !== trimmedUser) {
          const syncedCreds = { username: json.username, pass: trimmedPass };
          setAdminCredentials(syncedCreds);
          localStorage.setItem(ADMIN_CREDS_KEY, JSON.stringify(syncedCreds));
        }
      }
    } catch (err) {
      console.warn('Backend login unavailable, using local credential fallback:', err);
    }

    const localMatch = trimmedUser === adminCredentials.username && trimmedPass === adminCredentials.pass;

    if (backendVerified || localMatch) {
      setIsAdminLoggedIn(true);
      localStorage.setItem(ADMIN_SESSION_KEY, 'true');
      setShowAdminModal(false);
      setShowAdminDrawer(true);
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    setShowAdminDrawer(false);
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  };

  const updateProfile = (profileUpdate: Partial<ProfileInfo>) => {
    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...profileUpdate },
    }));
  };

  const updateAbout = (aboutUpdate: Partial<AboutData>) => {
    setData((prev) => ({
      ...prev,
      about: { ...prev.about, ...aboutUpdate },
    }));
  };

  const setAccentTheme = (accent: 'amber' | 'emerald' | 'blue' | 'purple' | 'crimson') => {
    setData((prev) => ({ ...prev, accentTheme: accent }));
  };

  // Publications CRUD
  const addPublication = (pub: Omit<PublicationItem, 'id'>) => {
    const newPub: PublicationItem = { ...pub, id: 'pub-' + Date.now() };
    setData((prev) => ({ ...prev, publications: [newPub, ...(prev.publications || [])] }));
  };

  const updatePublication = (id: string, pub: Partial<PublicationItem>) => {
    setData((prev) => ({
      ...prev,
      publications: (prev.publications || []).map((p) => (p.id === id ? { ...p, ...pub } : p)),
    }));
  };

  const deletePublication = (id: string) => {
    setData((prev) => ({
      ...prev,
      publications: (prev.publications || []).filter((p) => p.id !== id),
    }));
  };

  // Testimonials CRUD
  const addTestimonial = (test: Omit<TestimonialItem, 'id'>) => {
    const newTest: TestimonialItem = { ...test, id: 'test-' + Date.now() };
    setData((prev) => ({ ...prev, testimonials: [newTest, ...(prev.testimonials || [])] }));
  };

  const updateTestimonial = (id: string, test: Partial<TestimonialItem>) => {
    setData((prev) => ({
      ...prev,
      testimonials: (prev.testimonials || []).map((t) => (t.id === id ? { ...t, ...test } : t)),
    }));
  };

  const deleteTestimonial = (id: string) => {
    setData((prev) => ({
      ...prev,
      testimonials: (prev.testimonials || []).filter((t) => t.id !== id),
    }));
  };

  // Education CRUD
  const addEducation = (item: Omit<EducationItem, 'id'>) => {
    const newItem: EducationItem = { ...item, id: 'edu-' + Date.now() };
    setData((prev) => ({ ...prev, education: [...prev.education, newItem] }));
  };

  const updateEducation = (id: string, item: Partial<EducationItem>) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.map((e) => (e.id === id ? { ...e, ...item } : e)),
    }));
  };

  const deleteEducation = (id: string) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.filter((e) => e.id !== id),
    }));
  };

  // Skills CRUD
  const addSkillCategory = (cat: Omit<SkillCategory, 'id'>) => {
    const newCat: SkillCategory = { ...cat, id: 'sk-' + Date.now() };
    setData((prev) => ({ ...prev, skills: [...prev.skills, newCat] }));
  };

  const updateSkillCategory = (id: string, cat: Partial<SkillCategory>) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === id ? { ...s, ...cat } : s)),
    }));
  };

  const deleteSkillCategory = (id: string) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id),
    }));
  };

  // Emerging Tech CRUD
  const addEmergingTech = (item: Omit<EmergingTechItem, 'id'>) => {
    const newItem: EmergingTechItem = { ...item, id: 'em-' + Date.now() };
    setData((prev) => ({ ...prev, emergingTech: [...prev.emergingTech, newItem] }));
  };

  const updateEmergingTech = (id: string, item: Partial<EmergingTechItem>) => {
    setData((prev) => ({
      ...prev,
      emergingTech: prev.emergingTech.map((e) => (e.id === id ? { ...e, ...item } : e)),
    }));
  };

  const deleteEmergingTech = (id: string) => {
    setData((prev) => ({
      ...prev,
      emergingTech: prev.emergingTech.filter((e) => e.id !== id),
    }));
  };

  // Projects CRUD
  const addProject = (proj: Omit<ProjectItem, 'id'>) => {
    const newProj: ProjectItem = { ...proj, id: 'proj-' + Date.now() };
    setData((prev) => ({ ...prev, projects: [newProj, ...prev.projects] }));
  };

  const updateProject = (id: string, proj: Partial<ProjectItem>) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...proj } : p)),
    }));
  };

  const deleteProject = (id: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  // Certifications CRUD
  const addCertification = (cert: Omit<CertificationItem, 'id'>) => {
    const newCert: CertificationItem = { ...cert, id: 'cert-' + Date.now() };
    setData((prev) => ({ ...prev, certifications: [newCert, ...prev.certifications] }));
  };

  const updateCertification = (id: string, cert: Partial<CertificationItem>) => {
    setData((prev) => ({
      ...prev,
      certifications: prev.certifications.map((c) => (c.id === id ? { ...c, ...cert } : c)),
    }));
  };

  const deleteCertification = (id: string) => {
    setData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((c) => c.id !== id),
    }));
  };

  // Internships CRUD
  const addInternship = (item: Omit<InternshipItem, 'id'>) => {
    const newItem: InternshipItem = { ...item, id: 'intern-' + Date.now() };
    setData((prev) => ({ ...prev, internships: [...prev.internships, newItem] }));
  };

  const updateInternship = (id: string, item: Partial<InternshipItem>) => {
    setData((prev) => ({
      ...prev,
      internships: prev.internships.map((i) => (i.id === id ? { ...i, ...item } : i)),
    }));
  };

  const deleteInternship = (id: string) => {
    setData((prev) => ({
      ...prev,
      internships: prev.internships.filter((i) => i.id !== id),
    }));
  };

  // Custom Sections CRUD
  const addCustomSection = (sec: Omit<CustomSection, 'id'>) => {
    const newSec: CustomSection = { ...sec, id: 'cs-' + Date.now() };
    setData((prev) => ({ ...prev, customSections: [...prev.customSections, newSec] }));
  };

  const updateCustomSection = (id: string, sec: Partial<CustomSection>) => {
    setData((prev) => ({
      ...prev,
      customSections: prev.customSections.map((c) => (c.id === id ? { ...c, ...sec } : c)),
    }));
  };

  const deleteCustomSection = (id: string) => {
    setData((prev) => ({
      ...prev,
      customSections: prev.customSections.filter((c) => c.id !== id),
    }));
  };

  // Section Visibility
  const toggleSectionVisibility = (sectionKey: keyof SectionVisibilityMap) => {
    setData((prev) => ({
      ...prev,
      sectionVisibility: {
        ...prev.sectionVisibility,
        [sectionKey]: !prev.sectionVisibility[sectionKey],
      },
    }));
  };

  // Utils
  const resetToDefaults = () => {
    if (window.confirm('Are you sure you want to reset all portfolio data to defaults?')) {
      setData(initialPortfolioData);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  };

  const exportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Sanaullah_Portfolio_Backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const importJSON = (jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.profile && parsed.projects && parsed.certifications) {
        setData(parsed);
        return true;
      }
    } catch (e) {
      console.error('Invalid JSON file imported:', e);
    }
    return false;
  };

  return (
    <PortfolioContext.Provider
      value={{
        data,
        theme,
        toggleTheme,
        isAdminLoggedIn,
        loginAdmin,
        logoutAdmin,
        adminCredentials,
        updateAdminCredentials,
        showAdminModal,
        setShowAdminModal,
        showAdminDrawer,
        setShowAdminDrawer,
        supabaseStatus,
        supabaseMsg,
        syncToSupabaseNow,
        loadFromSupabaseNow,
        backendStatus,
        backendMsg,
        syncToBackendNow,
        loadFromBackendNow,
        showResumeModal,
        setShowResumeModal,
        selectedProject,
        setSelectedProject,
        selectedCert,
        setSelectedCert,
        updateProfile,
        updateAbout,
        setAccentTheme,
        addEducation,
        updateEducation,
        deleteEducation,
        addSkillCategory,
        updateSkillCategory,
        deleteSkillCategory,
        addEmergingTech,
        updateEmergingTech,
        deleteEmergingTech,
        addProject,
        updateProject,
        deleteProject,
        addPublication,
        updatePublication,
        deletePublication,
        addTestimonial,
        updateTestimonial,
        deleteTestimonial,
        addCertification,
        updateCertification,
        deleteCertification,
        addInternship,
        updateInternship,
        deleteInternship,
        addCustomSection,
        updateCustomSection,
        deleteCustomSection,
        toggleSectionVisibility,
        resetToDefaults,
        exportJSON,
        importJSON,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};
