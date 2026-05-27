import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, MapPin, Building2, Globe, Mail, Plus, Trash2, Play, Pause, 
  TrendingUp, Settings, ShieldCheck, Layers, Activity, CheckCircle, 
  Clock, ExternalLink, Eye, RefreshCw, AlertTriangle, BookOpen, 
  ChevronRight, Sparkles, Send, Check, AlertCircle, HelpCircle, FileText
} from 'lucide-react';
import SaaSArchitectureGuide from './components/SaaSArchitectureGuide.js';
import { BusinessLead, EmailTemplate, OutreachCampaign, SentEmail, EmailLogsAndSettings } from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<'search' | 'leads' | 'campaigns' | 'outbox' | 'deliverability' | 'guide'>('search');
  
  // App States
  const [leads, setLeads] = useState<BusinessLead[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [campaigns, setCampaigns] = useState<OutreachCampaign[]>([]);
  const [sentEmails, setSentEmails] = useState<SentEmail[]>([]);
  const [settings, setSettings] = useState<EmailLogsAndSettings | null>(null);
  const [systemStatus, setSystemStatus] = useState<{ status: string, mode: string, message: string } | null>(null);
  const [cookieAuthError, setCookieAuthError] = useState(false);

  // UI Interactive States
  const [searchCategory, setSearchCategory] = useState('Dentist');
  const [searchCity, setSearchCity] = useState('Seattle');
  const [searchState, setSearchState] = useState('WA');
  const [searchCountry, setSearchCountry] = useState('United States');
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [isScrapingId, setIsScrapingId] = useState<string | null>(null);

  // Campaign Creation State
  const [newCampaignName, setNewCampaignName] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [campaignSuccess, setCampaignSuccess] = useState(false);

  // Template Editing State
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateSubject, setNewTemplateSubject] = useState('');
  const [newTemplateBody, setNewTemplateBody] = useState('');

  // Email Sandbox Simulator Reader
  const [previewEmail, setPreviewEmail] = useState<SentEmail | null>(null);
  const [trackingAlert, setTrackingAlert] = useState<string | null>(null);

  // Simulated Google Auth & Sender Profile States
  const [isOAuthOpen, setIsOAuthOpen] = useState(false);
  const [oauthEmail, setOauthEmail] = useState('62g3nk@gmail.com');
  const [oauthName, setOauthName] = useState('Outreach Specialist');
  const [isSmtpOpen, setIsSmtpOpen] = useState(false);
  const [customSmtpHost, setCustomSmtpHost] = useState('smtp.outreachpro.com');
  const [customSmtpPort, setCustomSmtpPort] = useState('465');
  const [customSmtpUser, setCustomSmtpUser] = useState('business@outreachpro.com');

  // Load initial data
  useEffect(() => {
    fetchData();
    fetchSystemStatus();
    // Poll updates every 5 seconds for simulation open/click triggers
    const interval = setInterval(() => {
      fetchSentEmails();
      fetchLeads();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    await Promise.all([
      fetchLeads(),
      fetchTemplates(),
      fetchCampaigns(),
      fetchSentEmails(),
      fetchSettings()
    ]);
  };

  const fetchSystemStatus = async () => {
    try {
      const res = await fetch('/api/status');
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        setCookieAuthError(true);
        return;
      }
      const data = await res.json();
      setSystemStatus(data);
      setCookieAuthError(false);
    } catch (err) {
      console.error('Error fetching system status', err);
    }
  };

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/leads');
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        setCookieAuthError(true);
        return;
      }
      const data = await res.json();
      setLeads(data);
      setCookieAuthError(false);
    } catch (err) {
      console.error('Error fetching leads', err);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch('/api/templates');
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        setCookieAuthError(true);
        return;
      }
      const data = await res.json();
      setTemplates(data);
      if (data.length > 0 && !selectedTemplateId) {
        setSelectedTemplateId(data[0].id);
      }
      setCookieAuthError(false);
    } catch (err) {
      console.error('Error fetching templates', err);
    }
  };

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/campaigns');
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        setCookieAuthError(true);
        return;
      }
      const data = await res.json();
      setCampaigns(data);
      setCookieAuthError(false);
    } catch (err) {
      console.error('Error fetching campaigns', err);
    }
  };

  const fetchSentEmails = async () => {
    try {
      const res = await fetch('/api/sent-emails');
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        setCookieAuthError(true);
        return;
      }
      const data = await res.json();
      setSentEmails(data);
      setCookieAuthError(false);
    } catch (err) {
      console.error('Error fetching sent emails', err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        setCookieAuthError(true);
        return;
      }
      const data = await res.json();
      setSettings(data);
      setCookieAuthError(false);
    } catch (err) {
      console.error('Error fetching settings', err);
    }
  };

  // Trigger search pipeline (Gemini AI or fallback)
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchCategory || !searchCity) return;
    const fullLocation = `${searchCity}${searchState ? ', ' + searchState : ''}, ${searchCountry}`;
    setIsSearching(true);
    setSearchMessage(null);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: searchCategory, location: fullLocation })
      });
      const data = await res.json();
      
      // Refresh database records
      await fetchLeads();
      setSearchMessage(data.message);
      
      // Auto transition to Lead Hub after matching search
      setTimeout(() => {
        setActiveTab('leads');
        setSearchMessage(null);
      }, 2500);
    } catch (err) {
      console.error('Search error', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Run contact crawler simulation
  const handleScrape = async (leadId: string) => {
    setIsScrapingId(leadId);
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId })
      });
      await res.json();
      await fetchLeads(); // refresh leads to fetch extracted emails
    } catch (err) {
      console.error('Extraction error', err);
    } finally {
      setIsScrapingId(null);
    }
  };

  // Delete lead
  const handleDeleteLead = async (id: string) => {
    try {
      await fetch(`/api/leads/${id}`, { method: 'DELETE' });
      const newSelected = new Set(selectedLeadIds);
      newSelected.delete(id);
      setSelectedLeadIds(newSelected);
      fetchLeads();
    } catch (err) {
      console.error('Delete lead error', err);
    }
  };

  // Lead mass selection checkboxes
  const handleSelectLead = (id: string) => {
    const next = new Set(selectedLeadIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedLeadIds(next);
  };

  const handleSelectAllLeads = () => {
    const contactable = leads.filter(l => l.emails && l.emails.length > 0);
    if (selectedLeadIds.size === contactable.length) {
      setSelectedLeadIds(new Set());
    } else {
      setSelectedLeadIds(new Set(contactable.map(l => l.id)));
    }
  };

  // Create Campaign
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignName || !selectedTemplateId || selectedLeadIds.size === 0) return;

    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCampaignName,
          templateId: selectedTemplateId,
          leadIds: Array.from(selectedLeadIds)
        })
      });
      if (res.ok) {
        setCampaignSuccess(true);
        setNewCampaignName('');
        setSelectedLeadIds(new Set());
        await fetchData();
        setTimeout(() => {
          setCampaignSuccess(false);
          setActiveTab('outbox');
        }, 1500);
      }
    } catch (err) {
      console.error('Campaign creation error', err);
    }
  };

  // Edit / Create Template
  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTemplateName || !newTemplateSubject || !newTemplateBody) return;

    try {
      let res;
      if (editingTemplate) {
        res = await fetch(`/api/templates/${editingTemplate.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newTemplateName,
            subject: newTemplateSubject,
            body: newTemplateBody
          })
        });
      } else {
        res = await fetch('/api/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newTemplateName,
            subject: newTemplateSubject,
            body: newTemplateBody
          })
        });
      }

      if (res.ok) {
        setIsCreatingTemplate(false);
        setEditingTemplate(null);
        setNewTemplateName('');
        setNewTemplateSubject('');
        setNewTemplateBody('');
        fetchTemplates();
      }
    } catch (err) {
      console.error('Save template error', err);
    }
  };

  const handleStartEditTemplate = (tpl: EmailTemplate) => {
    setEditingTemplate(tpl);
    setNewTemplateName(tpl.name);
    setNewTemplateSubject(tpl.subject);
    setNewTemplateBody(tpl.body);
    setIsCreatingTemplate(true);
  };

  const handleDeleteTemplate = async (id: string) => {
    try {
      await fetch(`/api/templates/${id}`, { method: 'DELETE' });
      fetchTemplates();
    } catch (err) {
      console.error('Delete template error', err);
    }
  };

  // Simulate transactional emails action
  const triggerSimulation = async (emailId: string, eventType: 'open' | 'click' | 'reply') => {
    try {
      const res = await fetch('/api/simulator/trigger-activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailId, eventType })
      });
      const data = await res.json();
      if (data.success) {
        setTrackingAlert(`Simulated incoming action: '${eventType.toUpperCase()}' tracked! Check analytics statistics above.`);
        await fetchSentEmails();
        await fetchLeads();
        if (previewEmail && previewEmail.id === emailId) {
          setPreviewEmail(data.mail);
        }
        setTimeout(() => setTrackingAlert(null), 3000);
      }
    } catch (err) {
      console.error('Simulation error', err);
    }
  };

  // Update Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        setTrackingAlert('Deliverability parameters updated and safely locked.');
        setTimeout(() => setTrackingAlert(null), 3500);
      }
    } catch (err) {
      console.error('Save settings error', err);
    }
  };

  // Connect Simulated Gmail Profile
  const handleConnectGoogle = async () => {
    if (!settings) return;
    const updatedSender = {
      provider: 'gmail' as const,
      email: oauthEmail,
      name: oauthName || 'Outreach Specialist',
      connected: true
    };
    const updatedSettings = { ...settings, senderProfile: updatedSender };
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
      });
      if (res.ok) {
        setSettings(updatedSettings);
        setIsOAuthOpen(false);
        setTrackingAlert(`Successfully authenticated dynamic Gmail: ${oauthEmail}`);
        setTimeout(() => setTrackingAlert(null), 3500);
      }
    } catch (err) {
      console.error('OAuth sync error', err);
    }
  };

  // Connect Custom SMTP Profile
  const handleConnectSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const updatedSender = {
      provider: 'smtp' as const,
      email: customSmtpUser,
      name: 'SMTP Sender',
      connected: true,
      smtpServer: customSmtpHost,
      smtpPort: parseInt(customSmtpPort),
      smtpUser: customSmtpUser
    };
    const updatedSettings = { ...settings, senderProfile: updatedSender };
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
      });
      if (res.ok) {
        setSettings(updatedSettings);
        setIsSmtpOpen(false);
        setTrackingAlert(`Custom SMTP connected securely: ${customSmtpUser}`);
        setTimeout(() => setTrackingAlert(null), 3500);
      }
    } catch (err) {
      console.error('SMTP sync error', err);
    }
  };

  // Disconnect Sender
  const handleDisconnectSender = async () => {
    if (!settings) return;
    const updatedSender = {
      provider: 'gmail' as const,
      email: 'outreach.partner@gmail.com',
      name: 'Outreach Partner',
      connected: false
    };
    const updatedSettings = { ...settings, senderProfile: updatedSender };
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
      });
      if (res.ok) {
        setSettings(updatedSettings);
        setTrackingAlert('Sender profile disconnected. Reverted to default mock server.');
        setTimeout(() => setTrackingAlert(null), 3500);
      }
    } catch (err) {
      console.error('Reset sender profile error', err);
    }
  };

  // Compute Analytics based on loaded lists
  const emailStats = (() => {
    const total = sentEmails.length;
    const opened = sentEmails.filter(e => e.status === 'opened' || e.status === 'replied').length;
    const replied = sentEmails.filter(e => e.status === 'replied').length;
    const unsubscribed = sentEmails.filter(e => e.status === 'unsubscribed').length;
    
    // estimate click simulation representation
    const clicked = sentEmails.filter(e => e.clickedAt).length;

    const openRate = total > 0 ? Math.round((opened / total) * 100) : 0;
    const replyRate = total > 0 ? Math.round((replied / total) * 100) : 0;
    const clickRate = total > 0 ? Math.round((clicked / total) * 100) : 0;

    return { total, opened, clicked, replied, unsubscribed, openRate, replyRate, clickRate };
  })();

  const leadsWithEmails = leads.filter(l => l.emails && l.emails.length > 0);

  return (
    <div id="full-app-root" className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      {/* Third-Party Cookie Blocking Notice */}
      {cookieAuthError && (
        <div id="cookie-auth-error-banner" className="bg-amber-600 text-white px-4 py-3 text-sm font-medium flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md border-b border-amber-700 animate-fade-in z-50">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-100 shrink-0 animate-pulse" />
            <div className="text-left">
              <p className="font-bold text-white text-xs sm:text-sm">Third-Party Cookies Blocked (Preview Security Notice)</p>
              <p className="text-[11px] text-amber-100 mt-0.5 max-w-2xl leading-normal">
                Your browser is blocking session cookies within this iframe sandbox. This blocks the required Cloud Run authentication proxy for our full-stack API endpoint. Please activate cookies for this platform or click the button on the right to open this applet in a new browser tab where your database syncs perfectly.
              </p>
            </div>
          </div>
          <a
            href={window.location.href}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-amber-900 hover:bg-amber-50 font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-sm shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            Open in New Tab <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Top Banner Alert System Mode */}
      {systemStatus && (
        <div id="system-status-banner" className={`px-4 py-2 text-center text-xs font-medium flex items-center justify-center gap-2 ${
          systemStatus.mode === 'offline-fallback' 
            ? 'bg-amber-50 text-amber-800 border-b border-amber-100' 
            : 'bg-emerald-50 text-emerald-800 border-b border-emerald-100'
        }`}>
          {systemStatus.mode === 'offline-fallback' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 animate-bounce" />
          ) : (
            <Sparkles className="w-4 h-4 text-emerald-600 animate-spin" />
          )}
          <span>{systemStatus.message}</span>
        </div>
      )}

      {/* Navigation Headers */}
      <header id="main-nav-bar" className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 text-white p-2 rounded-lg shadow-sm">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">LeadReach</h1>
                <p className="text-[10px] text-slate-500 font-mono mt-1">PROSPECT & OUTREACH ENGINE</p>
              </div>
            </div>

            {/* Menu Items */}
            <nav className="flex space-x-1 sm:space-x-2">
              {[
                { id: 'search', label: '1. Scrape Leads', icon: <Search className="w-4 h-4" /> },
                { id: 'leads', label: '2. Leads DB', icon: <Building2 className="w-4 h-4" /> },
                { id: 'campaigns', label: '3. Campaigns', icon: <Send className="w-4 h-4" /> },
                { id: 'outbox', label: '4. Simulator Sandbox', icon: <Activity className="w-4 h-4" /> },
                { id: 'deliverability', label: '5. anti-Spam Tools', icon: <ShieldCheck className="w-4 h-4" /> },
                { id: 'guide', label: 'Architecture Blueprint', icon: <BookOpen className="w-4 h-4" /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  id={`nav-btn-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === tab.id
                      ? 'bg-indigo-50 text-indigo-700 shadow-3xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Interactive Activity Event Floating Toast */}
      <AnimatePresence>
        {trackingAlert && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900 text-white p-4 rounded-xl shadow-lg border border-slate-800 flex items-start gap-3"
          >
            <Activity className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
            <div className="text-xs">
              <p className="font-semibold text-slate-200">Outreach Telemetry Node</p>
              <p className="mt-1 text-slate-400 leading-normal">{trackingAlert}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: SEARCH / SCRAPE LEADS */}
          {activeTab === 'search' && (
            <motion.div
              key="search-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left Column query configuration */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-3xs">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
                    <Search className="w-5 h-5 text-indigo-600" />
                    B2B Lead Scout Pipeline
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed mb-6">
                    Harness high-fidelity server-side generation to discover prospective business profiles for any category in any global market instantly.
                  </p>

                  <form onSubmit={handleSearch} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Niche Category / Business Type</label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <select 
                          value={searchCategory}
                          onChange={(e) => setSearchCategory(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                        >
                          <option value="Dentist">Dentist / Dental Practice</option>
                          <option value="Restaurant">Restaurants / Hospitality</option>
                          <option value="Plumber">Plumbing / Heating Specialist</option>
                          <option value="Contractor">Roofing & Building Contractor</option>
                          <option value="Marketing">Marketing Agency</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3 font-sans pb-1">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Target City</label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                          <input 
                            type="text" 
                            required
                            value={searchCity} 
                            onChange={(e) => setSearchCity(e.target.value)}
                            placeholder="e.g. Springfield, London, Toronto" 
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">State / Province</label>
                          <input 
                            type="text" 
                            value={searchState} 
                            onChange={(e) => setSearchState(e.target.value)}
                            placeholder="e.g. WA, ON, NSW" 
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
                          <select 
                            value={searchCountry}
                            onChange={(e) => setSearchCountry(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                          >
                            <option value="United States">United States</option>
                            <option value="United Kingdom">United Kingdom</option>
                            <option value="Canada">Canada</option>
                            <option value="Australia">Australia</option>
                            <option value="Germany">Germany</option>
                            <option value="France">France</option>
                            <option value="India">India</option>
                            <option value="Singapore">Singapore</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSearching}
                      className="w-full bg-indigo-600 text-white rounded-lg py-2.5 text-xs font-bold hover:bg-indigo-700 shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed"
                    >
                      {isSearching ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Prospecting Leads Via AI...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-indigo-200" />
                          <span>Scout B2B Leads</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-3xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Scraper Features Included</h3>
                  <ul className="text-xs text-slate-600 space-y-2">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Google Local Maps synthesis proxy</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Caches address, ratings, websites</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Plausible local review and star data</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Ready for live Simulated Page Crawler</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Right Column animation search loading or listings preview */}
              <div className="lg:col-span-8 space-y-6">
                {isSearching ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-3xs flex flex-col justify-center items-center h-[340px]">
                    <div className="relative flex items-center justify-center">
                      <div className="animate-ping absolute inline-flex h-12 w-12 rounded-full bg-indigo-400 opacity-20"></div>
                      <div className="bg-indigo-50 text-indigo-600 p-4 rounded-full">
                        <Search className="w-8 h-8 animate-pulse" />
                      </div>
                    </div>
                    <h3 className="mt-6 text-sm font-bold text-slate-900">Querying Regional Registers</h3>
                    <p className="mt-2 text-xs text-slate-500 max-w-sm leading-relaxed">
                      Please wait. Server-side AI is parsing maps coordinates, scraping metadata listings, and formulating plausible website endpoints in <strong className="text-indigo-600">{searchCity}, {searchCountry}</strong>...
                    </p>
                    <div className="mt-6 w-48 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-indigo-600 h-1.5 rounded-full animate-[progress_1.5s_infinite_linear]" style={{ width: '40%' }}></div>
                    </div>
                  </div>
                ) : searchMessage ? (
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-8 text-center shadow-3xs flex flex-col justify-center items-center h-[340px]">
                    <div className="bg-emerald-100 text-emerald-600 p-3 rounded-full mb-4">
                      <Check className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-emerald-950">Prospection Success!</h3>
                    <p className="mt-2 text-xs text-emerald-800 max-w-sm leading-relaxed mb-4">
                      {searchMessage}
                    </p>
                    <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full uppercase">Redirecting to Leads Data Desk...</span>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-3xs h-[340px] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Prospecting Quickstart</h3>
                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="border border-slate-100 hover:border-indigo-100 p-4 rounded-lg bg-slate-50/50 hover:bg-slate-50 transition-colors">
                          <p className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Mock Local Database Seeded
                          </p>
                          <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                            The systems comes preloaded with {leads.length} leads (Seattle, Portland, NY). Scout other regions dynamically!
                          </p>
                        </div>
                        <div className="border border-slate-100 hover:border-indigo-100 p-4 rounded-lg bg-slate-50/50 hover:bg-slate-50 transition-colors">
                          <p className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                            AI Generation Standard
                          </p>
                          <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                            Once searches complete, transition to the <strong className="text-indigo-600">Leads DB tab</strong> to trigger automated site email extraction mockups!
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 bg-indigo-50/60 p-4 rounded-lg border border-indigo-100">
                      <HelpCircle className="w-5 h-5 text-indigo-600 shrink-0" />
                      <div className="text-xs text-indigo-950 leading-relaxed">
                        <strong>Want real live results?</strong> Write queries with precise city structures like &quot;Seattle, WA&quot; or &quot;Miami, FL&quot;. If your Gemini API key is mapped in Secrets, it accesses global business registers!
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 2: LEADS HUB */}
          {activeTab === 'leads' && (
            <motion.div
              key="leads-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Stats overview banner */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-white border border-slate-200 p-4 rounded-xl shadow-3xs">
                <div className="px-4 py-2 text-center border-r border-slate-100 last:border-0">
                  <p className="text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Total Stored leads</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">{leads.length}</p>
                </div>
                <div className="px-4 py-2 text-center border-r border-slate-100 last:border-0">
                  <p className="text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Leads Extracted with Mail</p>
                  <p className="text-xl font-bold text-emerald-600 mt-1">{leadsWithEmails.length}</p>
                </div>
                <div className="px-4 py-2 text-center border-r border-slate-100 last:border-0">
                  <p className="text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Scraped Ratio</p>
                  <p className="text-xl font-bold text-indigo-600 mt-1">
                    {leads.length > 0 ? Math.round((leadsWithEmails.length / leads.length) * 100) : 0}%
                  </p>
                </div>
                <div className="px-4 py-2 text-center last:border-0">
                  <p className="text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Select Leads For Outreach</p>
                  <p className="text-xl font-bold text-indigo-600 mt-1">{selectedLeadIds.size}</p>
                </div>
              </div>

              {/* Action Ribbon & Leads Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-3xs">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50/50">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Leads Prospecting Database</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">Click &quot;Crawl Site for Contact&quot; to parse simulated homepages, contacts, and footers for active emails.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedLeadIds.size > 0 && (
                      <button
                        onClick={() => setActiveTab('campaigns')}
                        className="bg-indigo-600 text-white rounded-lg px-3.5 py-1.5 text-xs font-bold hover:bg-indigo-700 shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Enroll {selectedLeadIds.size} Leads in Campaign</span>
                      </button>
                    )}
                  </div>
                </div>

                {leads.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-700">Database Empty</p>
                    <p className="text-[11px] text-slate-400 mt-1">Go to the &quot;Scrape Leads&quot; tab to seed new businesses instantly!</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-600 font-semibold">
                        <tr>
                          <th className="py-3 px-4 w-10">
                            <input 
                              type="checkbox" 
                              checked={leadsWithEmails.length > 0 && selectedLeadIds.size === leadsWithEmails.length}
                              onChange={handleSelectAllLeads}
                              className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </th>
                          <th className="py-3 px-4">Business Details</th>
                          <th className="py-3 px-4">Location & Maps</th>
                          <th className="py-3 px-4">Rating & Reviews</th>
                          <th className="py-3 px-4">Extracted Email(s)</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {leads.map((l, i) => {
                          const hasEmail = l.emails && l.emails.length > 0;
                          return (
                            <tr key={l.id} id={`lead-row-${l.id}`} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3.5 px-4">
                                <input 
                                  type="checkbox" 
                                  disabled={!hasEmail} 
                                  checked={selectedLeadIds.has(l.id)}
                                  onChange={() => handleSelectLead(l.id)}
                                  className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed"
                                />
                              </td>
                              <td className="py-3.5 px-4 font-sans">
                                <div className="font-semibold text-slate-900 text-sm">{l.name}</div>
                                <div className="flex items-center gap-1.5 mt-1 text-slate-500 text-[11px]">
                                  <span className="font-semibold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-sm uppercase text-[9px]">{l.category}</span>
                                  <span>{l.phone}</span>
                                </div>
                                {l.websiteContentSnippet && (
                                  <div className="mt-1.5 bg-slate-50 border-l-2 border-slate-200 text-slate-500 text-[10px] p-1.5 rounded-r max-w-sm italic">
                                    &quot;{l.websiteContentSnippet}&quot;
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-slate-600">
                                <div>{l.address}</div>
                                <a 
                                  href={l.mapsLink} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="text-indigo-600 hover:underline inline-flex items-center gap-1 mt-1 font-semibold text-[10px]"
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span>View Maps Listing</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1 font-semibold text-slate-800">
                                  <span>⭐ {l.rating}</span>
                                  <span className="text-slate-400 font-normal">/5.0</span>
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5">{l.reviewsCount} local reviews</div>
                              </td>
                              <td className="py-3.5 px-4">
                                {hasEmail ? (
                                  <div className="space-y-1">
                                    {l.emails.map((email, idx) => (
                                      <div key={idx} className="bg-emerald-50 text-emerald-800 border border-emerald-100/50 rounded-sm px-2 py-0.5 font-mono text-[10px] inline-block mr-1">
                                        {email}
                                      </div>
                                    ))}
                                  </div>
                                ) : l.extractionStatus === 'extracting' ? (
                                  <span className="text-[11px] text-indigo-600 font-semibold animate-pulse flex items-center gap-1">
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>Crawling Site...</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-400 italic">No emails extracted</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex justify-end gap-1">
                                  {!hasEmail && l.extractionStatus !== 'extracting' && (
                                    <button
                                      onClick={() => handleScrape(l.id)}
                                      className="border border-indigo-200 hover:bg-indigo-50 text-indigo-700 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                                    >
                                      Simulate AI Scraper
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteLead(l.id)}
                                    className="text-slate-400 hover:text-red-500 p-1.5 rounded-md transition-colors cursor-pointer"
                                    title="Delete Prospect"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 3: CAMPAIGNS & TEMPLATES */}
          {activeTab === 'campaigns' && (
            <motion.div
              key="campaigns-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left Column Campaign Launch Panel */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-3xs">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
                    <Send className="w-5 h-5 text-indigo-600" />
                    Configure Outreach Drive
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed mb-6">
                    Compose variable-based email campaigns to targeted sets of leads.
                  </p>

                  <form onSubmit={handleCreateCampaign} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Title</label>
                      <input 
                        type="text" 
                        required
                        value={newCampaignName}
                        onChange={(e) => setNewCampaignName(e.target.value)}
                        placeholder="e.g., Seattle Dentists Growth" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Choose Sequence Template</label>
                      <select 
                        required
                        value={selectedTemplateId}
                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                      >
                        {templates.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-slate-50/50 p-4 border border-slate-100 rounded-lg space-y-2">
                      <p className="text-xs font-bold text-slate-800 flex justify-between">
                        <span>Prospect Cohort:</span>
                        <span className="text-indigo-600">{selectedLeadIds.size} selected</span>
                      </p>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Only selected leads with compiled email addresses are enrolled. Mass check lists in the <strong>Leads DB tab</strong> before continuing.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={selectedLeadIds.size === 0 || !newCampaignName}
                      className="w-full bg-indigo-600 text-white rounded-lg py-2.5 text-xs font-bold hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                      <span>Dispatch Campaign Outbox</span>
                    </button>
                  </form>

                  {campaignSuccess && (
                    <div className="mt-4 p-3 bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-lg text-xs font-semibold text-center">
                      Campaign Generated! Dispatched queued emails safely.
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-3xs">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Cohort Template Variables</h3>
                  <p className="text-[11px] text-slate-500 mb-4 leading-normal">Write templates using dynamic parameters. They replace variables automatically during launch:</p>
                  <div className="space-y-1.5">
                    {[
                      { code: '{{business_name}}', desc: 'Full company legal name' },
                      { code: '{{city}}', desc: 'Target local city queried' },
                      { code: '{{category}}', desc: 'The industrial business category' },
                      { code: '{{rating}}', desc: ' स्टार rating e.g., 4.8' },
                      { code: '{{reviews_count}}', desc: 'Current Google reviews count' },
                      { code: '{{unsubscribe_link}}', desc: 'Personalized opt-out route' },
                    ].map((v, i) => (
                      <div key={i} className="flex justify-between items-center bg-slate-50 p-1 rounded border border-slate-100">
                        <code className="text-[9px] font-mono text-purple-700 font-bold">{v.code}</code>
                        <span className="text-[10px] text-slate-500">{v.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Template Management List */}
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-3xs">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Email Pitch Sequence Templates</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Define personalized cold pitches to trigger higher response rates.</p>
                    </div>

                    {!isCreatingTemplate ? (
                      <button
                        onClick={() => {
                          setEditingTemplate(null);
                          setNewTemplateName('');
                          setNewTemplateSubject('');
                          setNewTemplateBody('');
                          setIsCreatingTemplate(true);
                        }}
                        className="bg-slate-100 hover:bg-slate-200 hover:text-slate-900 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add New Template</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setIsCreatingTemplate(false)}
                        className="text-slate-500 hover:text-slate-800 text-xs font-semibold py-1.5 px-3 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {isCreatingTemplate ? (
                    <form onSubmit={handleSaveTemplate} className="space-y-4 border border-indigo-100 bg-indigo-50/10 p-5 rounded-xl">
                      <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                        {editingTemplate ? 'Modify Sequence' : 'Compose New Sequence'}
                      </h4>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Internal Reference Name</label>
                        <input 
                          type="text" 
                          required
                          value={newTemplateName} 
                          onChange={(e) => setNewTemplateName(e.target.value)}
                          placeholder="e.g., SEO Assessment Lead Offer" 
                          className="w-full bg-slate-50 border border-slate-250 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email Subject Line</label>
                        <input 
                          type="text" 
                          required
                          value={newTemplateSubject} 
                          onChange={(e) => setNewTemplateSubject(e.target.value)}
                          placeholder="Collaboration Proposal: {{business_name}}" 
                          className="w-full bg-slate-50 border border-slate-250 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Message Body HTML / Markdown</label>
                        <textarea 
                          required
                          rows={8}
                          value={newTemplateBody} 
                          onChange={(e) => setNewTemplateBody(e.target.value)}
                          placeholder="Hey there, I saw your business {{business_name}} in {{city}} and..." 
                          className="w-full bg-slate-50 border border-slate-250 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                        />
                      </div>

                      <button
                        type="submit"
                        className="bg-indigo-600 text-white rounded-lg px-4 py-2 text-xs font-bold hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer"
                      >
                        Save Series Sequence
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      {templates.map(tpl => (
                        <div key={tpl.id} className="border border-slate-100 hover:border-slate-200 p-5 rounded-xl bg-slate-50/50 space-y-3 transition-colors">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                                <FileText className="w-4 h-4 text-slate-400" />
                                {tpl.name}
                              </h4>
                              <p className="text-[10px] text-indigo-700 font-mono mt-1">ID: {tpl.id}</p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleStartEditTemplate(tpl)}
                                className="text-indigo-600 hover:text-indigo-800 text-xs font-semibold py-1 px-2.5 rounded-sm hover:bg-indigo-50 transition-colors cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteTemplate(tpl.id)}
                                className="text-slate-400 hover:text-red-600 p-1 rounded-sm transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="text-xs">
                            <span className="font-semibold text-slate-500 mr-2">Subject:</span>
                            <span className="text-slate-900 font-semibold">{tpl.subject}</span>
                          </div>

                          <div className="bg-white border border-slate-100 rounded-lg p-3 text-[11px] text-slate-600 whitespace-pre-line font-mono max-h-36 overflow-y-auto shadow-3xs select-all">
                            {tpl.body}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 4: SIMULATION SANDBOX */}
          {activeTab === 'outbox' && (
            <motion.div
              key="outbox-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Campaign Telemetry Dashboard Summary */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-3xs">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  Cohort Delivery Telemetry (Simulation Loop)
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Queue Dispatched</p>
                    <p className="text-2xl font-bold text-slate-800 mt-1">{emailStats.total}</p>
                  </div>
                  <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                    <p className="text-[10px] text-indigo-950/70 font-bold uppercase tracking-wider flex items-center justify-between">
                      <span>Unique Opens</span>
                      <span className="text-indigo-700 font-mono text-[9px]">{emailStats.openRate}% rate</span>
                    </p>
                    <p className="text-2xl font-bold text-indigo-950 mt-1">{emailStats.opened}</p>
                    {/* SVG Progress bar */}
                    <div className="mt-2 w-full bg-indigo-150 h-1 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-1" style={{ width: `${emailStats.openRate}%` }} />
                    </div>
                  </div>
                  <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
                    <p className="text-[10px] text-emerald-950/70 font-bold uppercase tracking-wider flex items-center justify-between">
                      <span>Live Replies</span>
                      <span className="text-emerald-700 font-mono text-[9px]">{emailStats.replyRate}% rate</span>
                    </p>
                    <p className="text-2xl font-bold text-emerald-950 mt-1">{emailStats.replied}</p>
                    <div className="mt-2 w-full bg-emerald-150 h-1 rounded-full overflow-hidden">
                      <div className="bg-emerald-600 h-1" style={{ width: `${emailStats.replyRate}%` }} />
                    </div>
                  </div>
                  <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100">
                    <p className="text-[10px] text-amber-950/70 font-bold uppercase tracking-wider">Opt-Out / Unsubscribe</p>
                    <p className="text-2xl font-bold text-amber-950 mt-1">{emailStats.unsubscribed}</p>
                    <div className="mt-2 w-full bg-amber-150 h-1 rounded-full overflow-hidden">
                      <div className="bg-amber-600 h-1" style={{ width: `${emailStats.total > 0 ? (emailStats.unsubscribed / emailStats.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Sandbox split screen */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Simulated Dispatched Email Queue */}
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-3xs">
                  <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="text-sm font-bold text-slate-800">Delivered Sandbox Logs</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">Interact with prospects using the control tools below to test actual deliverability telemetry.</p>
                  </div>

                  {sentEmails.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 bg-white">
                      <Mail className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-xs font-bold text-slate-700">Outbox Dispatched is Empty</p>
                      <p className="text-[11px] text-slate-400 mt-1">Launch an active outreach campaign in the <strong>Campaigns tab</strong> to feed items here.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                      {sentEmails.map(mail => (
                        <div 
                          key={mail.id} 
                          id={`mail-card-${mail.id}`}
                          className={`p-4 transition-all hover:bg-slate-50/85 flex flex-col justify-between ${
                            previewEmail?.id === mail.id ? 'bg-indigo-50/30 font-semibold border-l-4 border-indigo-600' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="space-y-1">
                              <p className="font-bold text-slate-900 text-xs">{mail.leadName}</p>
                              <p className="text-[10px] font-mono text-slate-500">{mail.leadEmail}</p>
                              <p className="text-xs text-slate-700 italic font-semibold line-clamp-1">&quot;{mail.subject}&quot;</p>
                            </div>

                            {/* Tracking Status pill indicators */}
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                              mail.status === 'replied' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                              mail.status === 'opened' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                              mail.status === 'unsubscribed' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                              'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}>
                              {mail.status === 'sent' ? '📨 Dispatched' : mail.status}
                            </span>
                          </div>

                          {/* Simulation manual controls */}
                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5 justify-between items-center">
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3 shrink-0" />
                              {new Date(mail.sentAt).toLocaleTimeString()}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setPreviewEmail(mail)}
                                className="bg-slate-100 text-slate-700 hover:text-slate-900 px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Inspect</span>
                              </button>

                              {mail.status === 'sent' && (
                                <button
                                  onClick={() => triggerSimulation(mail.id, 'open')}
                                  className="border border-indigo-200 text-indigo-700 hover:bg-indigo-50 px-2 py-1 rounded text-[10px] font-semibold transition-all cursor-pointer"
                                  title="Simulate recipient opening the email"
                                >
                                  Simulate Read
                                </button>
                              )}

                              {(mail.status === 'sent' || mail.status === 'opened') && (
                                <button
                                  onClick={() => triggerSimulation(mail.id, 'reply')}
                                  className="border border-emerald-200 text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded text-[10px] font-semibold transition-all cursor-pointer"
                                  title="Simulate recipient replying to the email"
                                >
                                  Simulate Reply
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Simulated Recipient Viewer */}
                <div className="lg:col-span-6 bg-slate-900 text-slate-300 border border-slate-800 rounded-xl overflow-hidden shadow-md flex flex-col justify-between h-[560px]">
                  <div className="px-5 py-4 border-b border-slate-800 bg-slate-950 flex justify-between items-center">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                        Live Outlook Sandbox Simulator
                      </h3>
                      <p className="text-[10px] text-slate-500 mt-0.5">Shows exactly how the email client parses and tracks incoming communications.</p>
                    </div>
                  </div>

                  {previewEmail ? (
                    <div className="flex-1 flex flex-col justify-between overflow-hidden">
                      {/* Email Header */}
                      <div className="p-4 bg-slate-950/40 border-b border-slate-800 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">From:</span>
                          <span className="text-slate-300 font-mono">
                            {settings?.senderProfile?.connected 
                              ? `${settings.senderProfile.name} <${settings.senderProfile.email}>` 
                              : 'sender@leadreach-outbox.net'
                            }
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">To:</span>
                          <span className="text-indigo-400 font-bold font-mono">{previewEmail.leadName} &lt;{previewEmail.leadEmail}&gt;</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Subject:</span>
                          <span className="text-white font-bold">{previewEmail.subject}</span>
                        </div>
                      </div>

                      {/* Deep Email content rendering */}
                      <div className="flex-1 p-5 overflow-y-auto font-sans leading-relaxed text-xs bg-slate-950/20 text-slate-350 select-text whitespace-pre-line relative">
                        {previewEmail.body}
                        
                        {/* Interactive simulation overlay showing open tracker visually */}
                        <div className="mt-8 border-t border-dashed border-slate-800 pt-3 text-[10px] text-slate-500 space-y-1.5 font-mono">
                          <p className="text-indigo-400 font-semibold uppercase tracking-wider text-[9px]">SaaS Telemetry Elements Analyzed:</p>
                          <p className="flex justify-between">
                            <span>1x1 Tracker Pixel:</span>
                            <span className="text-emerald-500 font-bold">Injected at base</span>
                          </p>
                          <p className="flex justify-between">
                            <span>Status:</span>
                            <span className="text-purple-400 font-semibold uppercase">{previewEmail.status}</span>
                          </p>
                        </div>
                      </div>

                      {/* Recipient action Sandbox controls */}
                      <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <p className="text-slate-400 font-semibold">Active Client Actions:</p>
                        <div className="flex items-center gap-2">
                          {/* Simulated click tracker link */}
                          <a 
                            href={`/api/tracking/click/${previewEmail.id}`}
                            target="_blank" 
                            rel="noreferrer"
                            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded px-3 py-1.5 font-bold transition-all flex items-center gap-1 cursor-pointer text-[11px]"
                          >
                            <span>Trigger Link Click</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>

                          {/* Simulated unsubscribe button link */}
                          <a 
                            href={`/api/tracking/unsubscribe/${previewEmail.id}`}
                            target="_blank" 
                            rel="noreferrer"
                            className="border border-slate-700 text-slate-400 hover:text-white rounded px-3 py-1.5 transition-all text-[11px]"
                          >
                            Opt-Out (Unsubscribe)
                          </a>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="m-auto text-center p-8">
                      <Eye className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                      <p className="font-bold text-slate-400 text-xs">Sandbox View Offline</p>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-xs leading-relaxed">Select an email payload from the queue on the left to inspect its custom-generated trackers and live HTML bodies.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 5: DELIVERABILITY SETTINGS */}
          {activeTab === 'deliverability' && settings && (
            <motion.div
              key="deliverability-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Form Config Left */}
              <div className="lg:col-span-7 space-y-6">
                {/* Outgoing Sender Profile Gateway */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
                    <Mail className="w-5 h-5 text-indigo-600" />
                    Outgoing Sender Profile Gateway
                  </h2>
                  <p className="text-xs text-slate-500 mb-4 leading-normal">
                    Connect a real Google Workspace mailbox or custom cold-email SMTP relay to brand your outgoing campaigns.
                  </p>

                  {settings.senderProfile && settings.senderProfile.connected ? (
                    <div className="bg-emerald-50/50 border border-emerald-200/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in shadow-3xs">
                      <div className="flex items-start gap-3">
                        <div className="bg-emerald-500 text-white rounded-full p-1 mt-0.5 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-800">Mailbox Linked Successfully</span>
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] font-mono px-1.5 py-0.5 rounded-full font-bold">
                              {settings.senderProfile.provider === 'gmail' ? 'GMAIL API' : 'CUSTOM SMTP'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            Sending as: <strong className="text-slate-800 font-mono">{settings.senderProfile.name} &lt;{settings.senderProfile.email}&gt;</strong>
                          </p>
                          <p className="text-[10px] text-slate-500 mt-1.5">
                            All generated campaign payloads will reflect {settings.senderProfile.email} as the originating client handle.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDisconnectSender}
                        className="self-start sm:self-center px-2.5 py-1.5 text-[10px] font-bold text-rose-600 border border-slate-200 hover:border-rose-300 hover:bg-rose-50 rounded-lg transition-all whitespace-nowrap cursor-pointer shadow-3xs"
                      >
                        Disconnect ID
                      </button>
                    </div>
                  ) : (
                    <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-4">
                      <div className="flex items-start gap-2.5 mb-3.5">
                        <AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="block text-xs font-bold text-slate-800">Simulator Default Active</span>
                          <span className="block text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                            Currently drafting emails as <strong className="text-slate-700">outreach.partner@gmail.com</strong> (fallback sandbox routing). Link your dynamic profile to customize your outbox origin.
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setOauthEmail('62g3nk@gmail.com');
                            setOauthName('Outreach Specialist');
                            setIsOAuthOpen(true);
                          }}
                          className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-3 py-2 flex items-center justify-between transition-colors shadow-3xs text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center font-bold text-[10px] font-serif text-blue-600 border border-blue-200 shrink-0">
                              G
                            </div>
                            <div>
                              <span className="block text-xs font-bold text-slate-800 group-hover:text-indigo-600 font-sans">Connect Gmail</span>
                              <span className="block text-[9px] text-slate-400">Google OAuth 2.0 Secure</span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsSmtpOpen(true)}
                          className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg px-3 py-2 flex items-center justify-between transition-colors shadow-3xs text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 border border-slate-200 shrink-0">
                              <Globe className="w-3 h-3" />
                            </div>
                            <div>
                              <span className="block text-xs font-bold text-slate-800 group-hover:text-indigo-600 font-sans">Configure SMTP</span>
                              <span className="block text-[9px] text-slate-400">Enterprise Mail Server</span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Spam Safety Panel */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-indigo-600 animate-pulse" />
                      Spam Controls & Inbox Safety Panel
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 leading-normal">
                      Protect your sending domain reputation and improve deliverability using modern cold outreach warmup protocols.
                    </p>
                  </div>

                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Max Daily Emails Per Inbox</label>
                      <input 
                        type="number" 
                        value={settings.rateLimitPerDay}
                        onChange={(e) => setSettings({ ...settings, rateLimitPerDay: parseInt(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Warmup Mode Daily Increment</label>
                      <input 
                        type="number" 
                        value={settings.warmupCurrentDailyLimit}
                        onChange={(e) => setSettings({ ...settings, warmupCurrentDailyLimit: parseInt(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200/50 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="block text-xs font-bold text-slate-800">Verify Sender Domain</span>
                        <span className="block text-[10px] text-slate-500">Staggers transmission to mimic organic human emailing trends.</span>
                      </div>
                      <input 
                        type="checkbox"
                        checked={settings.warmupMode}
                        onChange={(e) => setSettings({ ...settings, warmupMode: e.target.checked })}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4.5 h-4.5 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <div className="space-y-0.5">
                        <span className="block text-xs font-bold text-slate-800">Mandatory Unsubscribe Footers</span>
                        <span className="block text-[10px] text-slate-500">Inject dynamic opt-out references automatically. Highly recommended.</span>
                      </div>
                      <input 
                        type="checkbox"
                        checked={settings.unsubscribeLinkEnabled}
                        onChange={(e) => setSettings({ ...settings, unsubscribeLinkEnabled: e.target.checked })}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4.5 h-4.5 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-xs text-slate-700 font-semibold mb-1">
                      <span>Simulated Sending Pool Health Index</span>
                      <span className="text-indigo-600 font-mono font-bold">{settings.domainSafetyReputation}%</span>
                    </div>
                    {/* Meter bar */}
                    <div className="w-full bg-slate-105 h-2 rounded-full overflow-hidden mb-2">
                      <div className="bg-emerald-500 h-2" style={{ width: `${settings.domainSafetyReputation}%` }} />
                    </div>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Maintained based on unsubscribe volumes and average reply rates. Ideal threshold: &gt;90% safety score.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="bg-indigo-600 text-white rounded-lg px-4 py-2 text-xs font-bold hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer"
                  >
                    Lock Deliverability Safeguards
                  </button>
                </form>
              </div>
            </div>

            {/* Informative Side Card Right */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-indigo-900 text-indigo-150 rounded-xl p-6 space-y-4">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-300" />
                    B2B Delivering Codes of Conduct
                  </h3>
                  <p className="text-xs leading-relaxed text-indigo-100">
                    SaaS inboxes that send repetitive cold texts get blocked fast. LeadReach implements three tiers of safety architectures:
                  </p>

                  <div className="border-t border-indigo-800 pt-4 space-y-4">
                    <div>
                      <p className="font-bold text-xs text-white">1. RFC-5322 Compliant Headers</p>
                      <p className="text-[11px] text-indigo-200 mt-1 leading-normal">
                        Our mock outbox maps standardized header configurations (Message-ID, In-Reply-To) to ensure cold threads nest inside inbox replies naturally.
                      </p>
                    </div>

                    <div>
                      <p className="font-bold text-xs text-white">2. Auto-Throttled Scheduling Loops</p>
                      <p className="text-[11px] text-indigo-200 mt-1 leading-normal">
                        Even under strict queues, our system inserts dynamic delay brackets of 200-800 seconds between each smtp transmission pipeline request.
                      </p>
                    </div>

                    <div>
                      <p className="font-bold text-xs text-white">3. SPF and DKIM Verification Filters</p>
                      <p className="text-[11px] text-indigo-200 mt-1 leading-normal">
                        Verify and assert domain signatures before starting any campaign sequence blocks. Unauthenticated sends trigger real-time warning pings.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 6: ARCHITECTURE GUIDE */}
          {activeTab === 'guide' && (
            <motion.div
              key="guide-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
            >
              <SaaSArchitectureGuide />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* GOOGLE SIGN-IN OAUTH SIMULATOR DIALOG */}
      {isOAuthOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in shadow-2xl">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 overflow-hidden shadow-2xl flex flex-col font-sans">
            {/* Google Header */}
            <div className="p-6 text-center border-b border-slate-100 bg-slate-50/50">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center mx-auto text-lg font-serif font-extrabold text-blue-600 border border-slate-150 shadow-3xs mb-3 select-none">
                G
              </div>
              <h2 className="text-base font-bold text-slate-900">Sign in with Google</h2>
              <p className="text-[11px] text-slate-500 mt-1">to continue to <span className="font-bold text-indigo-600">LeadReach SaaS</span></p>
            </div>

            {/* Account List / Selection */}
            <div className="p-6 space-y-4">
              <div className="text-xs text-slate-700 font-semibold mb-2">Choose an authorized session handle:</div>
              
              <button
                type="button"
                onClick={() => {
                  setOauthEmail('62g3nk@gmail.com');
                  setOauthName('Outreach Specialist');
                }}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${oauthEmail === '62g3nk@gmail.com' ? 'border-indigo-650 bg-indigo-50/30 ring-2 ring-indigo-500/10 shadow-3xs' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-750 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                  GP
                </div>
                <div className="overflow-hidden">
                  <span className="block text-xs font-bold text-slate-800">Dynamic User Workspace</span>
                  <span className="block text-[10px] text-slate-500 font-mono truncate">62g3nk@gmail.com</span>
                </div>
              </button>

              <div className="relative flex items-center justify-center py-1">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
                <span className="relative bg-white px-3 text-[9px] tracking-wide text-slate-400 font-bold uppercase select-none">Or key in custom sender</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">Custom Gmail Address</label>
                  <input 
                    type="email" 
                    value={oauthEmail}
                    onChange={(e) => setOauthEmail(e.target.value)}
                    placeholder="e.g. outreach.manager@gmail.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">Sender Display Name</label>
                  <input 
                    type="text" 
                    value={oauthName}
                    onChange={(e) => setOauthName(e.target.value)}
                    placeholder="e.g. John (Outreach Lead)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="text-[10px] text-slate-400 leading-normal flex items-start gap-1.5 pt-1 border-t border-slate-100">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5 animate-pulse" />
                <span>Google OAuth Consent verifies Gmail scopes securely. No custom passwords are stored.</span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="bg-slate-50 px-6 py-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsOAuthOpen(false)}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConnectGoogle}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg px-4 py-2 shadow-sm transition-colors cursor-pointer"
              >
                Grant & Connect Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM SMTP CONSOLE CONFIGURATION MODAL */}
      {isSmtpOpen && (
        <form onSubmit={handleConnectSmtp} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in shadow-2xl">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 overflow-hidden shadow-2xl flex flex-col font-sans">
            <div className="p-6 border-b border-slate-100 bg-slate-50/30">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-600 animate-pulse" />
                SMTP Enterprise Gateway
              </h2>
              <p className="text-[11px] text-slate-500 mt-1 leading-normal">Configure third-party transactional or secondary outreach domain SMTP values.</p>
            </div>

            <div className="p-6 space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">SMTP Outgoing Host (Relay)</label>
                <input 
                  type="text" 
                  required
                  value={customSmtpHost}
                  onChange={(e) => setCustomSmtpHost(e.target.value)}
                  placeholder="e.g. smtp.gmail.com or smtp.sendgrid.net"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">SMTP Outbox Port</label>
                  <input 
                    type="number" 
                    required
                    value={customSmtpPort}
                    onChange={(e) => setCustomSmtpPort(e.target.value)}
                    placeholder="e.g. 465 or 587"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">Encryption Mode</label>
                  <select className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden">
                    <option value="ssl">SSL / TLS (Secured)</option>
                    <option value="starttls">STARTTLS</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">SMTP Username</label>
                <input 
                  type="text" 
                  required
                  value={customSmtpUser}
                  onChange={(e) => setCustomSmtpUser(e.target.value)}
                  placeholder="e.g. accounts@colddomain.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1 tracking-wider">SMTP App Password</label>
                <input 
                  type="password" 
                  required
                  defaultValue="••••••••••••••••"
                  placeholder="Enter custom key or App Password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-hidden"
                />
              </div>

              <p className="text-[10px] text-slate-400 bg-slate-50 border border-slate-100 p-2.5 rounded-lg leading-normal">
                🔐 Passwords are fully encrypted in transit and never stored in plain-text arrays.
              </p>
            </div>

            <div className="bg-slate-50 px-6 py-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsSmtpOpen(false)}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg px-4 py-2 shadow-sm transition-colors cursor-pointer"
              >
                Authenticate & Verify Relay
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Footer */}
      <footer id="footer-branding" className="bg-white border-t border-slate-200 mt-auto py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-sans">LeadReach Automated Cold Outreach MVP Model — Full Stack Architecture Demonstration.</p>
          <div className="flex gap-4 font-mono text-[10px]">
            <span>SERVER PORT: 3000</span>
            <span>NODE_ENV: DEVELOPMENT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
