import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, FileText, FolderKanban, Settings, Key, LogOut, 
  Plus, Edit, Trash2, Eye, EyeOff, Save, CheckCircle2, AlertCircle, Sparkles, TrendingUp,
  Globe, Copy, ExternalLink, Check, Clock, UserCheck, ShieldAlert, Mail, Download
} from 'lucide-react';
import { Article, Category, Tag, SiteSettings, AdminAccessRequest } from '../types.js';
import ArticleEditor from './ArticleEditor.js';
import FounderPhotoUpload from './FounderPhotoUpload.js';
import { 
  getArticles, 
  getArticleSummaries,
  getSettings,
  saveSettings, 
  deleteArticle, 
  createCategory, 
  deleteCategory, 
  createTag, 
  loginAdmin, 
  registerAdmin,
  requestPasswordReset,
  verifySession, 
  changeAdminPassword, 
  getPendingAdminRequests,
  approveAdminRequest,
  denyAdminRequest,
  getSubscribers,
  isSupabaseConfigured
} from '../lib/supabase.js';

interface AdminLayoutProps {
  navigate: (path: string) => void;
  categories: Category[];
  tags: Tag[];
  onRefreshData: () => void;
}

export default function AdminLayout({ navigate, categories, tags, onRefreshData }: AdminLayoutProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Active admin views: 'dashboard' | 'articles' | 'categories' | 'settings' | 'password' | 'editor' | 'gsc' | 'api' | 'subscribers'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'articles' | 'categories' | 'settings' | 'password' | 'editor' | 'gsc' | 'api' | 'subscribers'>('dashboard');
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [subscribers, setSubscribers] = useState<string[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);
  
  // API connection states
  const [agentApiKey, setAgentApiKey] = useState('');
  const [apiKeyLoading, setApiKeyLoading] = useState(false);
  const [apiKeyError, setApiKeyError] = useState('');
  const [copiedApiKey, setCopiedApiKey] = useState(false);
  const [copiedEndpointUrl, setCopiedEndpointUrl] = useState(false);
  const [isStaticDeployment, setIsStaticDeployment] = useState(false);

  // Settings edit states
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  // Forms states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [tagError, setTagError] = useState('');

  // Password fields
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [copiedSitemapRel, setCopiedSitemapRel] = useState(false);
  const [copiedFeedRel, setCopiedFeedRel] = useState(false);
  const [copiedSitemapFull, setCopiedSitemapFull] = useState(false);
  const [copiedFeedFull, setCopiedFeedFull] = useState(false);
  const [categorySuccess, setCategorySuccess] = useState(false);
  const [tagSuccess, setTagSuccess] = useState(false);

  // Pending admin registration requests
  const [pendingRequests, setPendingRequests] = useState<AdminAccessRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestActionMsg, setRequestActionMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Token management
  const getToken = () => localStorage.getItem('net_admin_token') || '';

  const fetchApiKey = async () => {
    setApiKeyLoading(true);
    setApiKeyError('');
    setIsStaticDeployment(false);
    try {
      const token = getToken();
      const response = await fetch('/api/v1/agent-api-key', {
        headers: {
          'x-admin-token': token
        }
      });
      
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html') || (!response.ok && response.status === 404)) {
        // This is a static host like Vercel returning index.html for unknown /api route
        setIsStaticDeployment(true);
        const fallbackKey = import.meta.env.VITE_AI_AGENT_API_KEY || 'netventures-agent-key-2026';
        setAgentApiKey(fallbackKey);
        return;
      }

      const data = await response.json();
      if (response.ok && data.success) {
        setAgentApiKey(data.apiKey);
      } else {
        setApiKeyError(data.message || 'Failed to fetch agent API key.');
      }
    } catch (err: any) {
      // If parsing JSON failed or network error occurred, check if we're on a static host
      if (err.message && (err.message.includes('Unexpected token') || err.message.includes('JSON') || err.message.includes('is not valid JSON'))) {
        setIsStaticDeployment(true);
        const fallbackKey = import.meta.env.VITE_AI_AGENT_API_KEY || 'netventures-agent-key-2026';
        setAgentApiKey(fallbackKey);
      } else {
        setApiKeyError(err.message || 'Error loading API key from server.');
      }
    } finally {
      setApiKeyLoading(false);
    }
  };

  // Check auth session on mount
  useEffect(() => {
    const token = getToken();
    if (token) {
      verifySession(token)
        .then(valid => {
          if (valid) {
            setIsAuthenticated(true);
            fetchAdminData();
          } else {
            localStorage.removeItem('net_admin_token');
          }
        })
        .catch(() => localStorage.removeItem('net_admin_token'));
    }
  }, []);

  const fetchPendingRequests = async () => {
    setRequestsLoading(true);
    try {
      const reqs = await getPendingAdminRequests();
      setPendingRequests(reqs);
    } catch (err) {
      console.warn('Error fetching pending admin requests:', err);
    } finally {
      setRequestsLoading(false);
    }
  };

  const fetchAdminData = async () => {
    try {
      const [artData, setData, reqData] = await Promise.all([
        getArticleSummaries(),
        getSettings(),
        getPendingAdminRequests()
      ]);

      setArticles(artData);
      setSiteSettings(setData);
      setPendingRequests(reqData);
    } catch (err) {
      console.error('Error fetching admin details:', err);
    }
  };

  const handleApproveRequest = async (id: string, reqEmail: string) => {
    try {
      await approveAdminRequest(id, reqEmail);
      setRequestActionMsg({ 
        text: `Approved access for ${reqEmail}. They can now sign in to the CMS.`, 
        type: 'success' 
      });
      fetchPendingRequests();
      setTimeout(() => setRequestActionMsg(null), 4000);
    } catch (err: any) {
      setRequestActionMsg({ 
        text: err.message || 'Failed to approve request.', 
        type: 'error' 
      });
    }
  };

  const handleDenyRequest = async (id: string, reqEmail: string) => {
    if (!window.confirm(`Are you sure you want to deny and remove the access request for ${reqEmail}?`)) return;
    try {
      await denyAdminRequest(id, reqEmail);
      setRequestActionMsg({ 
        text: `Access request for ${reqEmail} denied and deleted.`, 
        type: 'success' 
      });
      fetchPendingRequests();
      setTimeout(() => setRequestActionMsg(null), 4000);
    } catch (err: any) {
      setRequestActionMsg({ 
        text: err.message || 'Failed to deny request.', 
        type: 'error' 
      });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setAuthSuccessMsg('');
    setLoginLoading(true);

    try {
      const data = await loginAdmin(email, password);
      localStorage.setItem('net_admin_token', data.token);
      setIsAuthenticated(true);
      setPassword('');
      fetchAdminData();
    } catch (err: any) {
      setLoginError(err.message || 'Incorrect email or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setAuthSuccessMsg('');
    setLoginLoading(true);

    try {
      const res = await registerAdmin(email, password);
      if (res.success) {
        setAuthSuccessMsg(res.message);
        setPassword('');
        setIsAuthenticated(false);
      }
    } catch (err: any) {
      setLoginError(err.message || 'Registration failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setAuthSuccessMsg('');
    setLoginLoading(true);

    try {
      const success = await requestPasswordReset(email);
      if (success) {
        if (isSupabaseConfigured) {
          setAuthSuccessMsg('Password reset link sent! Please check your email inbox.');
        } else {
          setAuthSuccessMsg('Offline reset simulated. Default password is "admin123". Custom fallback saved.');
        }
      }
    } catch (err: any) {
      setLoginError(err.message || 'Failed to request password reset.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem('net_admin_token');
    setIsAuthenticated(false);
    setActiveTab('dashboard');
  };

  // Create Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryError('');
    if (!newCategoryName.trim()) return;

    try {
      const cat = await createCategory(newCategoryName, newCategoryDesc);
      if (cat) {
        setNewCategoryName('');
        setNewCategoryDesc('');
        setCategorySuccess(true);
        setTimeout(() => setCategorySuccess(false), 3000);
        onRefreshData();
      } else {
        setCategoryError('Failed to create category. Database returned an empty response.');
      }
    } catch (err: any) {
      console.error(err);
      setCategoryError(err.message || 'Failed to create category. Please verify your database connection or permissions.');
    }
  };

  // Delete Category
  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    setCategoryError('');

    try {
      const success = await deleteCategory(id);
      if (success) {
        onRefreshData();
      } else {
        setCategoryError('Failed to delete category.');
      }
    } catch (err: any) {
      console.error(err);
      setCategoryError(err.message || 'Failed to delete category.');
    }
  };

  // Create Tag
  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    setTagError('');
    if (!newTagName.trim()) return;

    try {
      const tag = await createTag(newTagName);
      if (tag) {
        setNewTagName('');
        setTagSuccess(true);
        setTimeout(() => setTagSuccess(false), 3000);
        onRefreshData();
      } else {
        setTagError('Failed to create tag.');
      }
    } catch (err: any) {
      console.error(err);
      setTagError(err.message || 'Failed to create tag. Please verify your database connection or permissions.');
    }
  };

  const [newDemoTitle, setNewDemoTitle] = useState('');
  const [newDemoCategory, setNewDemoCategory] = useState('Restaurant & Café');
  const [newDemoUrl, setNewDemoUrl] = useState('');
  const [newDemoDescription, setNewDemoDescription] = useState('');
  const [demoActionMsg, setDemoActionMsg] = useState<string | null>(null);

  const handleAddDemoSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteSettings || !newDemoTitle.trim() || !newDemoUrl.trim()) return;

    const normalizedUrl = newDemoUrl.trim().startsWith('http')
      ? newDemoUrl.trim()
      : `https://${newDemoUrl.trim()}`;

    const newEntry = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: newDemoTitle.trim(),
      category: newDemoCategory.trim() || 'Live Demo',
      url: normalizedUrl,
      description: newDemoDescription.trim()
    };

    const updatedSettings = {
      ...siteSettings,
      demoSites: [...(siteSettings.demoSites || []), newEntry]
    };

    setSiteSettings(updatedSettings);
    const saved = await saveSettings(updatedSettings);
    if (saved) {
      setNewDemoTitle('');
      setNewDemoUrl('');
      setNewDemoDescription('');
      setDemoActionMsg('Demo website added and published to homepage!');
      setTimeout(() => setDemoActionMsg(null), 3500);
      onRefreshData();
    }
  };

  const handleRemoveDemoSite = async (id: string) => {
    if (!siteSettings) return;
    const updatedSettings = {
      ...siteSettings,
      demoSites: (siteSettings.demoSites || []).filter((item) => item.id !== id)
    };
    setSiteSettings(updatedSettings);
    await saveSettings(updatedSettings);
    setDemoActionMsg('Demo website removed.');
    setTimeout(() => setDemoActionMsg(null), 3000);
    onRefreshData();
  };

  // Save Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteSettings) return;

    try {
      const success = await saveSettings(siteSettings);
      if (success) {
        setSettingsSuccess(true);
        setTimeout(() => setSettingsSuccess(false), 3500);
        onRefreshData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    try {
      const success = await changeAdminPassword(newPassword);
      if (success) {
        setPasswordSuccess('Password updated successfully! Please keep it secure.');
        setOldPassword('');
        setNewPassword('');
      }
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to update password');
    }
  };

  // Delete Article
  const handleDeleteArticle = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this article?')) return;

    try {
      const success = await deleteArticle(id);
      if (success) {
        fetchAdminData();
        onRefreshData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Open Editor for Edit or Create
  const handleOpenEditor = (id: string | null = null) => {
    setSelectedArticleId(id);
    setActiveTab('editor');
  };

  const handleEditorClose = () => {
    setActiveTab('articles');
    setSelectedArticleId(null);
    fetchAdminData();
    onRefreshData();
  };

  const handleLoadSubscribers = async () => {
    setActiveTab('subscribers');
    setSubsLoading(true);
    try {
      const data = await getSubscribers();
      setSubscribers(data || []);
    } catch (err) {
      console.error('Failed to load subscribers:', err);
    } finally {
      setSubsLoading(false);
    }
  };

  const handleDownloadCSV = () => {
    if (subscribers.length === 0) return;
    const csvContent = ['email', ...subscribers].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'subscribers.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Stats summaries
  const totalViews = articles.reduce((acc, curr) => acc + (curr.views || 0), 0);
  const totalPublished = articles.filter(a => a.status === 'published').length;
  const totalDrafts = articles.filter(a => a.status === 'draft').length;

  // Unauthenticated - Render Login screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4 py-12 transition-colors duration-200">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -translate-y-12 translate-x-12 w-48 h-48 bg-gold-500/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="text-center mb-6">
            <div className="inline-flex p-3 bg-zinc-800 text-white rounded-xl mb-4">
              <Sparkles className="h-6 w-6 text-gold-500" />
            </div>
            <h2 className="font-display font-bold text-2xl text-white tracking-tight">NetVentures CMS Login</h2>
            <p className="mt-2 text-xs text-gray-400">
              {isSupabaseConfigured 
                ? '🔐 Authenticating with live Supabase database' 
                : '💾 Running in offline fallback database mode'}
            </p>
          </div>

          {/* Tab Selection */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-950 rounded-lg mb-6 border border-zinc-800/60 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setLoginError(''); setAuthSuccessMsg(''); }}
              className={`py-1.5 rounded-md transition-colors cursor-pointer ${authMode === 'login' ? 'bg-zinc-800 text-white shadow-xs' : 'text-gray-400 hover:text-white'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setLoginError(''); setAuthSuccessMsg(''); }}
              className={`py-1.5 rounded-md transition-colors cursor-pointer ${authMode === 'register' ? 'bg-zinc-800 text-white shadow-xs' : 'text-gray-400 hover:text-white'}`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('forgot'); setLoginError(''); setAuthSuccessMsg(''); }}
              className={`py-1.5 rounded-md transition-colors cursor-pointer ${authMode === 'forgot' ? 'bg-zinc-800 text-white shadow-xs' : 'text-gray-400 hover:text-white'}`}
            >
              Recover
            </button>
          </div>

          <form 
            onSubmit={
              authMode === 'login' ? handleLogin : 
              authMode === 'register' ? handleRegister : 
              handleForgotPassword
            } 
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. editor@netventures.online"
                required
                className="w-full px-4 py-3 rounded-xl border border-zinc-700 bg-zinc-950 text-white placeholder-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-gold-500 focus:border-gold-500 text-sm transition-all"
              />
            </div>

            {authMode !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === 'register' ? 'Choose a strong password' : 'Enter password'}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-zinc-700 bg-zinc-950 text-white placeholder-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-gold-500 focus:border-gold-500 text-sm transition-all"
                />
              </div>
            )}

            {loginError && (
              <div className="flex items-start gap-2 p-3 rounded-xl border border-rose-500/10 bg-rose-500/5 text-rose-400 text-xs animate-shake">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            {authSuccessMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl border border-emerald-500/10 bg-emerald-500/5 text-emerald-400 text-xs">
                <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{authSuccessMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 px-4 rounded-xl bg-white text-zinc-950 hover:bg-zinc-100 font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              {loginLoading ? 'Processing...' : 
               authMode === 'login' ? 'Verify & Unlock CMS' : 
               authMode === 'register' ? 'Register Account' : 
               'Send Recovery Instructions'}
            </button>
          </form>

          {/* Quick Info context helper */}
          {!isSupabaseConfigured && authMode === 'login' && (
            <p className="mt-4 text-[11px] text-center text-zinc-500 font-mono">
              💡 Fallback credentials: admin@netventures.online / admin123
            </p>
          )}

          <div className="mt-8 pt-6 border-t border-zinc-800/80 text-center">
            <button
              onClick={() => navigate('/')}
              className="text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              ← Return to public website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated - Render Administrative Portal
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 transition-colors duration-200">
      
      {/* Top Admin Navbar */}
      <nav className="sticky top-0 z-40 bg-zinc-950 border-b border-zinc-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-zinc-800 text-gold-500 rounded">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <span className="font-display font-bold text-base tracking-tight">
                NetVentures <span className="text-gold-500 text-xs font-mono font-medium border border-gold-500/20 px-1.5 py-0.5 rounded ml-2">CMS Portal</span>
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => navigate('/')}
                className="px-3 py-1.5 text-xs text-gray-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
              >
                View Live Site
              </button>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 text-xs bg-zinc-800 text-gray-300 hover:text-rose-400 hover:bg-zinc-800 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sidebar Nav */}
          <aside className="lg:col-span-3">
            <div className="space-y-1 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-4 rounded-2xl shadow-xs sticky top-24 transition-colors">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Publishing Desk</p>
              
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <LayoutDashboard className="h-4.5 w-4.5" /> Dashboard
              </button>

              <button
                onClick={() => setActiveTab('articles')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'articles' || activeTab === 'editor'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <FileText className="h-4.5 w-4.5" /> Articles ({articles.length})
              </button>

              <button
                onClick={() => setActiveTab('categories')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'categories'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <FolderKanban className="h-4.5 w-4.5" /> Categories & Tags
              </button>

              <div className="h-px bg-gray-200 dark:bg-zinc-800 my-4" />
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Settings Desk</p>

              <button
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Settings className="h-4.5 w-4.5" /> 
                  <span>Site Configuration</span>
                </div>
                {pendingRequests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-black">
                    {pendingRequests.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('gsc')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'gsc'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <Globe className="h-4.5 w-4.5 text-gold-500" /> Google Search Console
              </button>

              <button
                onClick={() => { setActiveTab('api'); fetchApiKey(); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'api'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <Key className="h-4.5 w-4.5 text-gold-500" /> API Connection
              </button>

              <button
                onClick={handleLoadSubscribers}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'subscribers'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <Mail className="h-4.5 w-4.5" /> Subscribers
              </button>

              <button
                onClick={() => setActiveTab('password')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all text-left cursor-pointer ${
                  activeTab === 'password'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <Key className="h-4.5 w-4.5" /> Change Password
              </button>
            </div>
          </aside>

          {/* Core Content Area */}
          <main className="lg:col-span-9 space-y-6">
            
            {/* 1. DASHBOARD VIEW */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">Overview Dashboard</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Editorial performance and content metrics aggregated live.</p>
                  </div>
                  <button
                    onClick={() => handleOpenEditor()}
                    className="px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" /> New Article
                  </button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Articles</span>
                    <span className="text-3xl font-display font-bold text-gray-900 dark:text-white mt-2">{articles.length}</span>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs flex flex-col justify-between bg-emerald-500/2 dark:bg-emerald-500/1 border-emerald-500/10">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Published Posts</span>
                    <span className="text-3xl font-display font-bold text-emerald-800 dark:text-emerald-400 mt-2">{totalPublished}</span>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs flex flex-col justify-between bg-amber-500/2 dark:bg-amber-500/1 border-amber-500/10">
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Draft Content</span>
                    <span className="text-3xl font-display font-bold text-amber-800 dark:text-amber-400 mt-2">{totalDrafts}</span>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs flex flex-col justify-between bg-purple-500/2 dark:bg-purple-500/1 border-purple-500/10">
                    <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5" /> Total Traffic
                    </span>
                    <span className="text-3xl font-display font-bold text-purple-800 dark:text-purple-400 mt-2">{totalViews}</span>
                  </div>
                </div>

                {/* Latest list overview */}
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs">
                  <h3 className="font-display font-bold text-base text-gray-900 dark:text-white mb-4">Recently Managed Articles</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-zinc-800 text-gray-400 dark:text-gray-500 text-xs font-mono uppercase">
                          <th className="py-3 px-1 font-semibold">Title</th>
                          <th className="py-3 px-1 font-semibold">Category</th>
                          <th className="py-3 px-1 font-semibold">Views</th>
                          <th className="py-3 px-1 font-semibold">Status</th>
                          <th className="py-3 px-1 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/60 text-gray-700 dark:text-gray-300">
                        {articles.slice(0, 5).map((art) => (
                          <tr key={art.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/20">
                            <td className="py-4 px-1 font-medium text-gray-900 dark:text-white max-w-xs truncate">{art.title}</td>
                            <td className="py-4 px-1">{categories.find(c => c.id === art.categoryId)?.name || 'Default'}</td>
                            <td className="py-4 px-1 font-mono text-xs">{art.views}</td>
                            <td className="py-4 px-1">
                              <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase font-mono ${
                                art.status === 'published' 
                                  ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-400' 
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400'
                              }`}>
                                {art.status}
                              </span>
                            </td>
                            <td className="py-4 px-1 text-right space-x-1.5">
                              <button 
                                onClick={() => handleOpenEditor(art.id)}
                                className="p-1 hover:text-gold-500 text-gray-400 transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 2. ARTICLES VIEW */}
            {activeTab === 'articles' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">Articles Catalogue</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Compose, publish, draft, and optimize your business posts.</p>
                  </div>
                  <button
                    onClick={() => handleOpenEditor()}
                    className="px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" /> New Article
                  </button>
                </div>

                <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850/30 text-gray-400 dark:text-gray-500 text-xs font-mono uppercase">
                          <th className="py-3 px-6 font-semibold">Title</th>
                          <th className="py-3 px-4 font-semibold">Category</th>
                          <th className="py-3 px-4 font-semibold">Published At</th>
                          <th className="py-3 px-4 font-semibold">Views</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-6 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/60 text-gray-700 dark:text-gray-300">
                        {articles.map((art) => (
                          <tr key={art.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/20">
                            <td className="py-4 px-6 font-medium text-gray-900 dark:text-white max-w-sm truncate">{art.title}</td>
                            <td className="py-4 px-4">{categories.find(c => c.id === art.categoryId)?.name || 'Default'}</td>
                            <td className="py-4 px-4 font-mono text-xs text-gray-400">
                              {art.publishedAt ? new Date(art.publishedAt).toLocaleDateString() : '—'}
                            </td>
                            <td className="py-4 px-4 font-mono text-xs">{art.views}</td>
                            <td className="py-4 px-4">
                              <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase font-mono ${
                                art.status === 'published' 
                                  ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-400' 
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400'
                              }`}>
                                {art.status}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-right space-x-2.5">
                              <button 
                                onClick={() => handleOpenEditor(art.id)}
                                className="p-1 hover:text-gold-500 text-gray-400 transition-colors cursor-pointer inline-flex"
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteArticle(art.id)}
                                className="p-1 hover:text-rose-500 text-gray-400 transition-colors cursor-pointer inline-flex"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 3. CATEGORIES & TAGS VIEW */}
            {activeTab === 'categories' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fade-in">
                
                {/* Categories Management */}
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6">
                  <div>
                    <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">Site Categories</h3>
                    <p className="text-xs text-gray-400 mt-1">Silo your content categories to improve search architecture.</p>
                  </div>

                  <form onSubmit={handleCreateCategory} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Category Name</label>
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="e.g. AI tools, Affiliate Marketing"
                        required
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white placeholder-gray-400 text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Short Description</label>
                      <textarea
                        value={newCategoryDesc}
                        onChange={(e) => setNewCategoryDesc(e.target.value)}
                        placeholder="Explain topic category focus..."
                        rows={2}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white placeholder-gray-400 text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>

                    {categorySuccess && (
                      <p className="text-xs text-emerald-500 font-medium">Category created successfully!</p>
                    )}

                    {categoryError && (
                      <div className="flex items-start gap-2 p-3 rounded-xl border border-rose-500/10 bg-rose-500/5 text-rose-400 text-xs animate-shake">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>{categoryError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2 px-4 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Create Category
                    </button>
                  </form>

                  <div className="h-px bg-gray-100 dark:bg-zinc-800" />

                  {/* List categories */}
                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Current Categories</p>
                    <div className="divide-y divide-gray-100 dark:divide-zinc-800/60">
                      {categories.map((cat) => (
                        <div key={cat.id} className="py-2.5 flex items-center justify-between text-sm">
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">{cat.name}</p>
                            <p className="text-xs text-gray-400 truncate max-w-xs">{cat.description || 'No description'}</p>
                          </div>
                          {cat.id !== 'cat-1' && (
                            <button
                              onClick={() => handleDeleteCategory(cat.id)}
                              className="text-gray-400 hover:text-rose-500 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tags Management */}
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6">
                  <div>
                    <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">Content Tags</h3>
                    <p className="text-xs text-gray-400 mt-1">Granular keywords for programmatic and internal linking.</p>
                  </div>

                  <form onSubmit={handleCreateTag} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Tag Name</label>
                      <input
                        type="text"
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        placeholder="e.g. passive-income, productivity"
                        required
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white placeholder-gray-400 text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>

                    {tagSuccess && (
                      <p className="text-xs text-emerald-500 font-medium">Tag created successfully!</p>
                    )}

                    {tagError && (
                      <div className="flex items-start gap-2 p-3 rounded-xl border border-rose-500/10 bg-rose-500/5 text-rose-400 text-xs animate-shake">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>{tagError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2 px-4 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Create Tag
                    </button>
                  </form>

                  <div className="h-px bg-gray-100 dark:bg-zinc-800" />

                  {/* List tags */}
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Active Keywords</p>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <span 
                          key={tag.id}
                          className="px-2.5 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 font-mono text-xs capitalize"
                        >
                          #{tag.name.replace(/-/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* 4. SETTINGS VIEW */}
            {activeTab === 'settings' && siteSettings && (
              <div className="space-y-6 animate-fade-in">
                <FounderPhotoUpload 
                  settings={siteSettings} 
                  onSettingsSaved={() => {
                    onRefreshData();
                    getSettings().then(setSiteSettings);
                  }} 
                />

                {/* 4.1. PENDING ACCESS REQUESTS */}
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-zinc-800">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg">
                          <UserCheck className="h-5 w-5" />
                        </span>
                        <h2 className="font-display font-bold text-xl text-gray-900 dark:text-white tracking-tight">
                          Pending Access Requests
                        </h2>
                        {pendingRequests.filter(r => r.status === 'pending').length > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            {pendingRequests.filter(r => r.status === 'pending').length} Pending
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Review, approve, or deny registration requests for new admin access to the CMS.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={fetchPendingRequests}
                      disabled={requestsLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-750 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer self-start sm:self-auto disabled:opacity-50"
                    >
                      {requestsLoading ? 'Refreshing...' : 'Refresh List'}
                    </button>
                  </div>

                  {requestActionMsg && (
                    <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                      requestActionMsg.type === 'success'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                    }`}>
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{requestActionMsg.text}</span>
                    </div>
                  )}

                  {pendingRequests.filter(r => r.status === 'pending').length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-xl bg-gray-50/50 dark:bg-zinc-950/50 border border-dashed border-gray-200 dark:border-zinc-800 text-gray-400 text-xs space-y-1">
                      <p className="font-semibold text-gray-700 dark:text-gray-300">No pending access requests</p>
                      <p className="text-gray-400 dark:text-gray-500">
                        When someone registers via /secret-cms-login, their request will appear here for your review and approval.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 dark:divide-zinc-800/60 border border-gray-100 dark:border-zinc-800 rounded-xl overflow-hidden">
                      {pendingRequests
                        .filter(r => r.status === 'pending')
                        .map((req) => (
                          <div
                            key={req.id || req.email}
                            className="p-4 bg-white dark:bg-zinc-900 hover:bg-gray-50/50 dark:hover:bg-zinc-850/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm text-gray-900 dark:text-white">
                                  {req.email}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                  <Clock className="h-3 w-3" /> Pending Approval
                                </span>
                              </div>
                              <p className="text-xs text-gray-400 font-mono">
                                Requested at: {req.requested_at ? new Date(req.requested_at).toLocaleString() : 'Recently'}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto">
                              <button
                                type="button"
                                onClick={() => handleApproveRequest(req.id, req.email)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDenyRequest(req.id, req.email)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600/10 hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 dark:hover:text-white border border-rose-600/20 text-xs font-semibold transition-all cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Deny
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* 4.2. VERCEL DEMO WEBSITES MANAGER */}
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-5">
                  <div>
                    <h2 className="font-display font-bold text-xl text-gray-900 dark:text-white tracking-tight">
                      Vercel Demo Websites (Homepage Showcase)
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Add your deployed Vercel demo links here so clients can view your live portfolio directly on the homepage.
                    </p>
                  </div>

                  <form onSubmit={handleAddDemoSite} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                        Demo Title *
                      </label>
                      <input
                        type="text"
                        value={newDemoTitle}
                        onChange={(e) => setNewDemoTitle(e.target.value)}
                        placeholder="e.g. Al-Noor Grill & Cafe Demo"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                        Category / Niche
                      </label>
                      <input
                        type="text"
                        value={newDemoCategory}
                        onChange={(e) => setNewDemoCategory(e.target.value)}
                        placeholder="e.g. Restaurant & Café"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                        Vercel Live URL *
                      </label>
                      <input
                        type="url"
                        value={newDemoUrl}
                        onChange={(e) => setNewDemoUrl(e.target.value)}
                        placeholder="https://your-demo-project.vercel.app"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                        Short Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={newDemoDescription}
                        onChange={(e) => setNewDemoDescription(e.target.value)}
                        placeholder="Bilingual Arabic/English menu, table booking, and WhatsApp order flow."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Plus className="h-4 w-4" /> Add Demo Website
                      </button>
                    </div>
                  </form>

                  {demoActionMsg && (
                    <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{demoActionMsg}</span>
                    </div>
                  )}

                  {(siteSettings.demoSites || []).length > 0 && (
                    <div className="divide-y divide-gray-100 dark:divide-zinc-800 border border-gray-100 dark:border-zinc-800 rounded-xl overflow-hidden">
                      {(siteSettings.demoSites || []).map((demo) => (
                        <div key={demo.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-950/50">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-gray-900 dark:text-white">{demo.title}</span>
                              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-gold-500/10 text-gold-600 dark:text-gold-400">
                                {demo.category}
                              </span>
                            </div>
                            <a
                              href={demo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 break-all"
                            >
                              {demo.url} <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDemoSite(demo.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/10 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <form onSubmit={handleSaveSettings} className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6">
                <div>
                  <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">Site Settings</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Configure public metadata, footers, logos, and disclosure notices.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Site Brand Name</label>
                    <input
                      type="text"
                      value={siteSettings.siteName}
                      onChange={(e) => setSiteSettings({ ...siteSettings, siteName: e.target.value })}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Contact Inquiry Email</label>
                    <input
                      type="email"
                      value={siteSettings.contactEmail}
                      onChange={(e) => setSiteSettings({ ...siteSettings, contactEmail: e.target.value })}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Site SEO Description</label>
                  <textarea
                    value={siteSettings.siteDescription}
                    onChange={(e) => setSiteSettings({ ...siteSettings, siteDescription: e.target.value })}
                    required
                    rows={2}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Custom Footer Copyright Statement</label>
                  <input
                    type="text"
                    value={siteSettings.footerText}
                    onChange={(e) => setSiteSettings({ ...siteSettings, footerText: e.target.value })}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Affiliate Compliance Disclosure</label>
                  <textarea
                    value={siteSettings.affiliateDisclosure}
                    onChange={(e) => setSiteSettings({ ...siteSettings, affiliateDisclosure: e.target.value })}
                    required
                    rows={3}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-gray-100 dark:border-zinc-800/50">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Google Analytics 4 Measurement ID (GA4)</label>
                    <input
                      type="text"
                      value={siteSettings.googleAnalyticsId || ''}
                      onChange={(e) => setSiteSettings({ ...siteSettings, googleAnalyticsId: e.target.value })}
                      placeholder="e.g. G-XXXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Google Search Console Verification Tag / ID</label>
                    <input
                      type="text"
                      value={siteSettings.googleSearchConsoleVerification || ''}
                      onChange={(e) => setSiteSettings({ ...siteSettings, googleSearchConsoleVerification: e.target.value })}
                      placeholder="e.g. google-site-verification=XXXXXXXXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                    />
                  </div>
                </div>

                {settingsSuccess && (
                  <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/10 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 text-xs">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    <span>Configuration updated successfully! Dynamic cache refreshed.</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="h-4 w-4" /> Save Configuration
                </button>
              </form>
            </div>
          )}

            {/* 4.5. GOOGLE SEARCH CONSOLE INTEGRATION VIEW */}
            {activeTab === 'gsc' && siteSettings && (
              <div className="space-y-6 animate-fade-in">
                {/* Intro */}
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-gold-500/10 text-gold-500 rounded-lg">
                      <Globe className="h-5 w-5" />
                    </span>
                    <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">Google Search Console Integration</h2>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Verify site ownership, manage metadata verification tokens, and register XML sitemaps to unlock Google Search indexes.
                  </p>
                </div>

                {/* Live Head Verification Scan Card */}
                <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 text-white space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -translate-y-6 translate-x-6 w-32 h-32 bg-gold-500/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-gold-500 font-bold uppercase tracking-widest bg-gold-500/10 px-3 py-1 rounded-full">
                        Live Status Check
                      </span>
                      <h3 className="font-display font-bold text-lg text-white mt-2">Homepage Verification Header Tag</h3>
                    </div>
                    <div>
                      {siteSettings.googleSearchConsoleVerification ? (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <Check className="h-3.5 w-3.5" /> Verification Active
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
                          Setup Pending
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-zinc-400 leading-relaxed font-mono bg-zinc-900 p-3.5 rounded-xl border border-zinc-800">
                    {siteSettings.googleSearchConsoleVerification ? (
                      <div>
                        <span className="text-emerald-400">✔ Tag Found: </span>
                        <span>{`<meta name="google-site-verification" content="${
                          siteSettings.googleSearchConsoleVerification.includes('content=')
                            ? (siteSettings.googleSearchConsoleVerification.match(/content="([^"]+)"/) || ['', siteSettings.googleSearchConsoleVerification])[1]
                            : siteSettings.googleSearchConsoleVerification
                        }" />`}</span>
                      </div>
                    ) : (
                      <span className="text-amber-400">⚠ No GSC verification metadata detected in site header. Follow instructions below to configure.</span>
                    )}
                  </div>
                </div>

                {/* Main Setup Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Step-by-Step GSC Setup */}
                  <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6">
                    <div>
                      <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">Verification Walkthrough</h3>
                      <p className="text-xs text-gray-400 mt-1">Activate site analytics and index processing in 3 quick steps.</p>
                    </div>

                    <div className="space-y-4 text-xs">
                      <div className="flex gap-3">
                        <div className="h-6 w-6 rounded-full bg-zinc-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 flex items-center justify-center font-bold flex-shrink-0">1</div>
                        <div className="space-y-1 mt-0.5">
                          <p className="font-bold text-gray-900 dark:text-white">Get Meta Tag from Google</p>
                          <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                            Log into Google Search Console, add <strong>https://www.netventures.online/</strong> as your property, and select <strong>HTML Tag</strong> verification.
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <div className="h-6 w-6 rounded-full bg-zinc-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 flex items-center justify-center font-bold flex-shrink-0">2</div>
                        <div className="space-y-1 mt-0.5">
                          <p className="font-bold text-gray-900 dark:text-white">Save in your CMS Panel</p>
                          <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                            Paste the full line or the token code in the input on the right side. Our platform automatically processes and injects it into public headers.
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <div className="h-6 w-6 rounded-full bg-zinc-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 flex items-center justify-center font-bold flex-shrink-0">3</div>
                        <div className="space-y-1 mt-0.5">
                          <p className="font-bold text-gray-900 dark:text-white">Verify Ownership</p>
                          <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                            Return to Search Console and click the <strong>Verify</strong> button. Google will read your www.netventures.online home page and grant full access.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="h-px bg-gray-100 dark:bg-zinc-800" />

                    {/* Sitemaps & Feeds */}
                    <div className="space-y-5">
                      <div>
                        <h4 className="font-display font-bold text-sm text-gray-900 dark:text-white">SEO Index Submission</h4>
                        <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                          ⚠️ <strong>Important:</strong> Google Search Console already pre-fills <code>https://www.netventures.online/</code>. 
                          You must submit <strong>only the relative file path</strong> below!
                        </p>
                      </div>

                      <div className="space-y-4">
                        {/* Sitemap submission */}
                        <div className="p-4 rounded-xl border border-gray-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-gray-700 dark:text-zinc-300">1. Sitemap XML</span>
                            <span className="text-[10px] bg-gold-500/10 text-gold-500 dark:text-gold-400 font-semibold px-2 py-0.5 rounded-md">Primary</span>
                          </div>
                          
                          <div className="space-y-2.5">
                            {/* Relative submission copy block */}
                            <div>
                              <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                Relative Path (Submit to Google Search Console)
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  readOnly
                                  value="sitemap.xml"
                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-gray-900 dark:text-white text-xs font-mono select-all focus:outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText("sitemap.xml");
                                    setCopiedSitemapRel(true);
                                    setTimeout(() => setCopiedSitemapRel(false), 2000);
                                  }}
                                  className="py-1.5 px-3 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1 flex-shrink-0"
                                >
                                  {copiedSitemapRel ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" /> Copy Path
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Full URL copy block */}
                            <div>
                              <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                Full Index URL (For Reference)
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  readOnly
                                  value="https://www.netventures.online/sitemap.xml"
                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 text-gray-400 text-xs font-mono select-all focus:outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText("https://www.netventures.online/sitemap.xml");
                                    setCopiedSitemapFull(true);
                                    setTimeout(() => setCopiedSitemapFull(false), 2000);
                                  }}
                                  className="p-1.5 border border-gray-200 dark:border-zinc-800 hover:border-gold-500/50 rounded-lg text-gray-400 hover:text-gold-500 transition-colors cursor-pointer flex-shrink-0"
                                  title="Copy Full URL"
                                >
                                  {copiedSitemapFull ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* RSS Feed submission */}
                        <div className="p-4 rounded-xl border border-gray-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-gray-700 dark:text-zinc-300">2. RSS Feed XML</span>
                            <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-gray-500 dark:text-gray-400 font-semibold px-2 py-0.5 rounded-md">Syndication</span>
                          </div>

                          <div className="space-y-2.5">
                            {/* Relative submission copy block */}
                            <div>
                              <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                Relative Path (Submit to Google Search Console)
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  readOnly
                                  value="rss.xml"
                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-gray-900 dark:text-white text-xs font-mono select-all focus:outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText("rss.xml");
                                    setCopiedFeedRel(true);
                                    setTimeout(() => setCopiedFeedRel(false), 2000);
                                  }}
                                  className="py-1.5 px-3 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1 flex-shrink-0"
                                >
                                  {copiedFeedRel ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" /> Copy Path
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Full URL copy block */}
                            <div>
                              <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                Full Index URL (For Reference)
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  readOnly
                                  value="https://www.netventures.online/rss.xml"
                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 text-gray-400 text-xs font-mono select-all focus:outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText("https://www.netventures.online/rss.xml");
                                    setCopiedFeedFull(true);
                                    setTimeout(() => setCopiedFeedFull(false), 2000);
                                  }}
                                  className="p-1.5 border border-gray-200 dark:border-zinc-800 hover:border-gold-500/50 rounded-lg text-gray-400 hover:text-gold-500 transition-colors cursor-pointer flex-shrink-0"
                                  title="Copy Full URL"
                                >
                                  {copiedFeedFull ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Edit Form */}
                  <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6">
                    <div>
                      <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">GSC Settings</h3>
                      <p className="text-xs text-gray-400 mt-1">Update your verification credentials in real-time.</p>
                    </div>

                    <form onSubmit={handleSaveSettings} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                          Verification Content or Meta Tag
                        </label>
                        <textarea
                          rows={4}
                          value={siteSettings.googleSearchConsoleVerification || ''}
                          onChange={(e) => {
                            let val = e.target.value.trim();
                            // If they pasted a whole HTML tag, let's extract the token for a flawless UX!
                            if (val.includes('content=')) {
                              const match = val.match(/content="([^"]+)"/) || val.match(/content='([^']+)'/);
                              if (match) {
                                val = match[1];
                              }
                            }
                            setSiteSettings({ ...siteSettings, googleSearchConsoleVerification: val });
                          }}
                          placeholder={`Paste full tag like:\n<meta name="google-site-verification" content="2zinRBxabCJQyBF..." />\n\nOr just the token:\n2zinRBxabCJQyBF...`}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white placeholder-gray-400 text-xs font-mono focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                        />
                        <p className="text-[10px] text-gray-400 mt-1.5 leading-relaxed">
                          💡 Tip: You can paste the entire code line provided by Google. Our smart CMS will cleanly parse and save only the valid token.
                        </p>
                      </div>

                      {settingsSuccess && (
                        <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/10 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 text-xs">
                          <CheckCircle2 className="h-4.5 w-4.5" />
                          <span>Google verification token updated successfully!</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Save className="h-4 w-4" /> Save Configuration
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* SUBSCRIBERS VIEW */}
            {activeTab === 'subscribers' && (
              <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">Newsletter Subscribers</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Total count: {subscribers.length}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadCSV}
                    disabled={subscribers.length === 0 || subsLoading}
                    className="px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Download className="h-4 w-4" /> Download CSV
                  </button>
                </div>

                {subsLoading ? (
                  <div className="py-12 text-center text-gray-400">
                    <p className="text-sm">Loading...</p>
                  </div>
                ) : subscribers.length === 0 ? (
                  <div className="py-12 text-center text-gray-400">
                    <p className="text-sm">No subscribers yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-gray-100 dark:border-zinc-800 rounded-xl">
                    <table className="min-w-full divide-y divide-gray-100 dark:divide-zinc-800">
                      <thead>
                        <tr className="bg-zinc-50 dark:bg-zinc-900/50">
                          <th className="px-4 py-2.5 text-left text-xs font-mono font-bold uppercase text-gray-500 dark:text-gray-400 w-16">#</th>
                          <th className="px-4 py-2.5 text-left text-xs font-mono font-bold uppercase text-gray-500 dark:text-gray-400">Email</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/60 text-sm text-gray-700 dark:text-gray-300">
                        {subscribers.map((subEmail, idx) => (
                          <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                            <td className="px-4 py-3 font-mono text-xs text-gray-400">{idx + 1}</td>
                            <td className="px-4 py-3 font-mono text-sm">{subEmail}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 5. PASSWORD CHANGE VIEW */}
            {activeTab === 'password' && (
              <form onSubmit={handleChangePassword} className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">Security Credentials</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Regularly update your admin credentials to prevent unauthorized publishing.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Original Password</label>
                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">New Complex Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-900 dark:text-white text-sm focus:outline-hidden focus:ring-1 focus:ring-gold-500"
                    />
                  </div>
                </div>

                {passwordError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/10 bg-rose-500/5 text-rose-500 text-xs">
                    <AlertCircle className="h-4.5 w-4.5" />
                    <span>{passwordError}</span>
                  </div>
                )}

                {passwordSuccess && (
                  <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/10 bg-emerald-500/5 text-emerald-500 text-xs">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Change Password
                </button>
              </form>
            )}

            {/* API Connection Tab View */}
            {activeTab === 'api' && (
              <div className="space-y-6 animate-fade-in">
                <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-xs space-y-6">
                  <div>
                    <h2 className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">AI Agent REST API Connection</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Configure and connect your autonomous AI agents or local writing scripts with the NetVentures Publishing Engine.</p>
                  </div>

                  {isStaticDeployment && (
                    <div className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400 text-xs flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-amber-500" />
                      <div>
                        <p className="font-bold text-sm">Vercel Static Hosting Mode Detected</p>
                        <p className="mt-1 text-gray-500 dark:text-gray-400 leading-relaxed text-[11px]">
                          Because this site is currently running on Vercel as a static client-side application, the server-side REST API publishing endpoints (like <code>/api/v1/articles</code>) are not active.
                        </p>
                        <p className="mt-1.5 text-gray-500 dark:text-gray-400 leading-relaxed text-[11px]">
                          <strong>How to handle this:</strong> 
                          <br />
                          1. Your AI Agent can connect and publish <strong>directly to your database</strong> using your Supabase credentials (which you can manage in <em>Site Configuration</em>).
                          <br />
                          2. Alternatively, if you deploy this full-stack publishing engine onto <strong>Cloud Run</strong> or any active Node.js server container, the full REST API endpoint below will automatically activate and secure itself using the API key shown below.
                        </p>
                      </div>
                    </div>
                  )}

                  {apiKeyLoading ? (
                    <div className="py-12 text-center text-gray-400">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500 mb-2"></div>
                      <p className="text-xs">Securely fetching API key from backend...</p>
                    </div>
                  ) : apiKeyError ? (
                    <div className="p-4 rounded-xl border border-rose-500/10 bg-rose-500/5 text-rose-400 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4.5 w-4.5 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold">Failed to Retrieve API Key</p>
                        <p className="mt-0.5 text-gray-400">{apiKeyError}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      
                      {/* Token Section */}
                      <div className="p-5 rounded-xl border border-gold-500/10 bg-gold-500/2 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 bg-gold-500/10 text-gold-500 rounded-md">
                              <Key className="h-4 w-4" />
                            </span>
                            <span className="text-xs font-bold text-gray-700 dark:text-zinc-200 uppercase tracking-wider">Your Secure AI Agent API Key</span>
                          </div>
                          <span className="text-[10px] uppercase font-mono tracking-wider text-amber-500 font-semibold px-2 py-0.5 rounded-md bg-amber-500/5 border border-amber-500/10">
                            Keep Secret
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="relative flex-1">
                            <input
                              type={copiedApiKey ? "text" : "password"}
                              readOnly
                              value={agentApiKey || 'netventures-agent-key-2026'}
                              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-gray-950 dark:text-white text-sm font-mono focus:outline-hidden"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(agentApiKey || 'netventures-agent-key-2026');
                              setCopiedApiKey(true);
                              setTimeout(() => setCopiedApiKey(false), 2000);
                            }}
                            className="py-3 px-5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5 shrink-0"
                          >
                            {copiedApiKey ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-500" /> Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" /> Copy API Key
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-[11px] text-gray-400 leading-relaxed">
                          💡 <strong>How to give this to your Agent:</strong> Tell your agent to include this key in the <code>Authorization</code> header as <code>Bearer {agentApiKey || 'your-key'}</code> or as an <code>x-api-key</code> header when publishing articles or uploading media assets.
                        </p>
                      </div>

                      {/* Endpoint Base URL */}
                      <div className="space-y-2">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                          API Base URL (Endpoint)
                        </span>
                        <div className="flex items-center gap-3">
                          <input
                            type="text"
                            readOnly
                            value={`${window.location.origin}/api/v1`}
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-gray-700 dark:text-zinc-300 text-sm font-mono focus:outline-hidden"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(`${window.location.origin}/api/v1`);
                              setCopiedEndpointUrl(true);
                              setTimeout(() => setCopiedEndpointUrl(false), 2000);
                            }}
                            className="py-3 px-5 border border-gray-200 dark:border-zinc-800 rounded-xl hover:border-gold-500/30 text-gray-600 dark:text-gray-300 hover:text-gold-500 font-semibold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                          >
                            {copiedEndpointUrl ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-500" /> Copied Base URL!
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" /> Copy URL
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Interactive Playground Link */}
                      <div className="p-4 rounded-xl border border-emerald-500/10 bg-emerald-500/2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-gray-800 dark:text-zinc-100 flex items-center gap-1.5">
                            <Sparkles className="h-4 w-4 text-gold-500" /> API Documentation & Sandbox
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">Explore the OpenAPI 3.0 specifications, schemas, models, and run direct API sandboxing within our Swagger portal.</p>
                        </div>
                        <a
                          href="/api/v1/docs"
                          target="_blank"
                          rel="noreferrer"
                          className="py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1 flex-shrink-0"
                        >
                          Open API Docs <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>

                      <div className="h-px bg-gray-100 dark:bg-zinc-800" />

                      {/* Endpoints Reference Grid */}
                      <div className="space-y-3">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                          Available Agent API Methods
                        </span>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Method 1 */}
                          <div className="p-4 rounded-xl border border-gray-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold rounded">
                                POST
                              </span>
                              <span className="text-xs font-semibold text-gray-900 dark:text-white font-mono">
                                /api/v1/articles
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              Compose and publish a search-optimized article. Dynamic SEO calculations for slugs, read-times, structured schemas, meta fields, and OG maps are auto-generated at execution.
                            </p>
                          </div>

                          {/* Method 2 */}
                          <div className="p-4 rounded-xl border border-gray-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-mono font-bold rounded">
                                PUT
                              </span>
                              <span className="text-xs font-semibold text-gray-900 dark:text-white font-mono">
                                /api/v1/articles/:id
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              Update an existing draft or published article by its unique database ID or URL slug. Merges attributes and recalculates sitemaps, RSS feeds, and SEO tags automatically.
                            </p>
                          </div>

                          {/* Method 3 */}
                          <div className="p-4 rounded-xl border border-gray-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold rounded">
                                POST
                              </span>
                              <span className="text-xs font-semibold text-gray-900 dark:text-white font-mono">
                                /api/v1/upload
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              Upload high-resolution media, cover photos, or post illustrations. Supports binary file uploads or Base64 encoded JSON data strings. Returns a public, responsive image URL.
                            </p>
                          </div>

                          {/* Method 4 */}
                          <div className="p-4 rounded-xl border border-gray-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-zinc-500/15 text-gray-600 dark:text-gray-400 text-[10px] font-mono font-bold rounded">
                                GET
                              </span>
                              <span className="text-xs font-semibold text-gray-900 dark:text-white font-mono">
                                /api/v1/categories
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              Fetch lists of active content categories (slugs, UUIDs, descriptions) to correctly map and classify programmatic articles generated by the agent.
                            </p>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              </div>
            )}

            {/* 6. EDITOR VIEW */}
            {activeTab === 'editor' && (
              <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-6 rounded-2xl shadow-xs animate-fade-in">
                <ArticleEditor 
                  articleId={selectedArticleId}
                  categories={categories}
                  tags={tags}
                  onClose={handleEditorClose}
                  getToken={getToken}
                />
              </div>
            )}

          </main>

        </div>
      </div>

    </div>
  );
}
