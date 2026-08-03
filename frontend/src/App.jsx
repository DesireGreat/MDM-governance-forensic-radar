/* eslint-disable no-unused-vars */
import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { 
  Database, LayoutDashboard, Users, Activity, FileText, Search, 
  Send, Upload, Zap, CheckCircle, Trash2, ArrowLeft, Settings, 
  Menu, ChevronLeft, ChevronRight, Sliders, ShieldCheck, MapPin, 
  AlertCircle, Info, Check, Filter, MousePointerClick, BarChart3, PieChart as PieIcon 
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, CartesianGrid, LineChart, Line, ScatterChart, Scatter, ZAxis 
} from 'recharts';

// --- STYLING CONSTANTS ---
const COLORS = ['#22C55E', '#EF4444', '#EAB308']; // Green, Red, Yellow for Ecosystem

// --- REUSABLE COMPONENTS ---

const StatCard = ({ label, value, sub, onClick, isClickable, colorClass = "text-slate-800" }) => (
  <div 
    onClick={onClick}
    className={`bg-white p-6 rounded-[32px] shadow-sm border border-slate-100 text-center transition-all duration-300 group ${isClickable ? 'cursor-pointer hover:border-blue-500 hover:shadow-xl hover:-translate-y-1' : ''}`}
  >
    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 group-hover:text-blue-500 transition-colors">{label}</div>
    <div className={`text-2xl font-black ${colorClass}`}>{value}</div>
    <div className={`text-[10px] font-bold mt-1 uppercase tracking-tighter ${isClickable ? 'text-blue-500 italic flex items-center justify-center gap-1' : 'text-slate-400'}`}>
       {isClickable && <MousePointerClick size={10}/>} {sub}
    </div>
  </div>
);

const mapContainerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '32px'
};

const center = {
  lat: 20.5937, 
  lng: 78.9629
};

// Custom Marker Icons for GIS Risk Levels
const getMarkerIcon = (risk) => {
    const color = risk === 'High' ? 'red' : risk === 'Medium' ? 'orange' : 'green';
    return `http://maps.google.com/mapfiles/ms/icons/${color}-dot.png`;
};

export default function App() {
  // --- CORE STATE ---
  const [file, setFile] = useState(null);
  const [masterType, setMasterType] = useState('Vendor Master');
  const [loadingStep, setLoadingStep] = useState(0); 
  const [data, setData] = useState(null);
  const [view, setView] = useState('executive'); 
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Feature 7: Visual Pipeline Stages
  const checklistItems = [
    "Upload Source File", 
    "Identify Master Metadata", 
    "Validate Rule Engine", 
    "Find Multi-field Duplicates", 
    "Calculate Regional Risk", 
    "Generate AI Assessment"
  ];

  // --- ACTIONS ---

  const resetAudit = () => { 
    setFile(null); 
    setData(null); 
    setLoadingStep(0); 
    setView('executive'); 
  };

  // Heartbeat Effect: Ensures UI stays synced with backend background tasks
  useEffect(() => {
    if (loadingStep === 5) {
      const heartbeat = setInterval(async () => {
        try {
          const res = await axios.get('http://127.0.0.1:8000/get-updates');
          if (res.data && res.data.metrics) {
            setData(res.data);
          }
        } catch (err) { 
          console.debug("Background Heartbeat: Waiting for data changes..."); 
        }
      }, 5000);
      return () => clearInterval(heartbeat);
    }
  }, [loadingStep]);

  const handleFile = (e) => { if (e.target.files[0]) setFile(e.target.files[0]); };

  const runScan = useCallback(async () => {
    setLoadingStep(1);
    // Visual processing delay for the pipeline
    for (let i = 1; i <= checklistItems.length; i++) {
      setLoadingStep(i);
      await new Promise(r => setTimeout(r, 100)); 
    }
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('master_type', masterType);
      const res = await axios.post('http://127.0.0.1:8000/scan', formData);
      setData(res.data);
      setLoadingStep(checklistItems.length + 1); // Jump to step 7 (finished)
    } catch (err) {
      alert("Backend Connectivity Error. Ensure main.py is running on port 8000.");
      setLoadingStep(0);
    }
  }, [file, masterType, checklistItems.length]);

  const bulkNotify = async () => {
    try {
        const res = await axios.post('http://127.0.0.1:8000/bulk-dispatch');
        if (res.data.status === "success") alert("Rejection payloads dispatched via SMTP.");
    } catch (err) { alert("SMTP Link Error"); }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans antialiased text-slate-900 selection:bg-blue-100">
      
      {/* SLIDING SIDEBAR COMPONENT */}
      <aside className={`bg-white border-r border-slate-200 transition-all duration-500 ease-in-out sticky top-0 h-screen hidden lg:flex flex-col z-50 ${isCollapsed ? 'w-24' : 'w-72'}`}>
        <div className="p-8 flex items-center justify-between border-b border-slate-50">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-blue-600 p-2.5 rounded-2xl shadow-lg shadow-blue-200 flex-shrink-0 animate-in zoom-in duration-300">
              <Database className="text-white" size={24} />
            </div>
            {!isCollapsed && (
              <h1 className="text-xl font-black italic underline decoration-blue-600 decoration-4 underline-offset-4 whitespace-nowrap animate-in slide-in-from-left duration-500">
                MDM Radar
              </h1>
            )}
          </div>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-3">
          {[
            { id: 'executive', label: 'Executive Summary', icon: <LayoutDashboard size={20}/> },
            { id: 'audit', label: 'Audit Trail', icon: <Activity size={20}/> },
            { id: 'duplicates', label: 'Duplicates Detail', icon: <Users size={20}/> },
            { id: 'bank', label: 'Bank Integrity', icon: <ShieldCheck size={20}/> },
            { id: 'location', label: 'Geo Triangulation', icon: <MapPin size={20}/> },
            { id: 'logistics', label: 'Logistic Audit', icon: <Activity size={20}/> },
            { id: 'config', label: 'Configuration', icon: <Settings size={20}/> }
          ].map(item => (
            <button 
              key={item.id} 
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl font-bold transition-all duration-300 group ${
                view === item.id 
                  ? 'bg-blue-600 text-white shadow-xl shadow-blue-100 translate-x-2' 
                  : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
              }`}
            >
              <div className="flex-shrink-0 group-hover:scale-110 transition-transform">{item.icon}</div>
              {!isCollapsed && <span className="text-sm whitespace-nowrap">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-50">
           <button 
             onClick={() => setIsCollapsed(!isCollapsed)}
             className="w-full flex items-center justify-center p-3 bg-slate-50 rounded-2xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
           >
             {isCollapsed ? <ChevronRight size={20}/> : <div className="flex items-center gap-2 font-black text-[10px] uppercase"><ChevronLeft size={16}/> Collapse Workspace</div>}
           </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-8 lg:p-12 overflow-y-auto max-w-[1600px] mx-auto">
        
        {/* TOP SYSTEM HEADER */}
        <header className="flex justify-between items-center mb-12">
            <div className="flex items-center gap-6">
                <div className="px-6 py-3 bg-white border border-slate-200 rounded-full text-[11px] font-black text-slate-500 tracking-[0.2em] uppercase shadow-sm flex items-center gap-3">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  N-to-N Link Status: <span className="text-green-600">Connected</span>
                </div>
                
                {data && (
                    <button onClick={bulkNotify} className="group flex items-center gap-3 px-6 py-3 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all active:scale-95">
                        <Send size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"/> Notify All Owners
                    </button>
                )}
            </div>

            {loadingStep > 5 && (
                <button onClick={resetAudit} className="flex items-center gap-3 px-6 py-3 bg-white border-2 border-slate-100 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 transition-all shadow-sm">
                    <ArrowLeft size={16} /> New Health Audit
                </button>
            )}
        </header>

        {/* LOADING PIPELINE SCREEN */}
        {loadingStep > 0 && loadingStep <= checklistItems.length && (
          <div className="max-w-xl mx-auto mt-32 text-center">
            <div className="w-20 h-20 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-12 shadow-xl shadow-blue-50"></div>
            <div className="space-y-6 text-left bg-white p-10 rounded-[40px] shadow-2xl border border-slate-50">
                <h3 className="text-xl font-black text-slate-800 mb-4 uppercase tracking-tighter">AI Governance Pipeline</h3>
                {checklistItems.map((item, i) => (
                  <div key={i} className={`flex items-center gap-5 transition-all duration-700 ${loadingStep > i ? 'opacity-100' : 'opacity-20'}`}>
                    <div className={`p-2.5 rounded-xl ${loadingStep > i ? 'bg-green-100 text-green-600 shadow-sm' : 'bg-slate-100 text-slate-300'}`}>
                        {loadingStep > i ? <Check size={20} strokeWidth={4} /> : <div className="w-5 h-5 flex items-center justify-center font-bold text-xs">{i+1}</div>}
                    </div>
                    <span className="font-bold text-slate-700 text-lg tracking-tight">{item}</span>
                  </div>
                ))}
             </div>
          </div>
        )}

        {/* UPLOAD SCREEN */}
        {loadingStep === 0 && (
          <div className="max-w-2xl mx-auto mt-20 bg-white rounded-[50px] p-20 shadow-2xl border border-slate-100 text-center animate-in zoom-in duration-700">
            <div className="w-24 h-24 bg-blue-50 rounded-[32px] flex items-center justify-center mx-auto mb-10 text-blue-600 shadow-inner">
                <Upload size={48} strokeWidth={2.5}/>
            </div>
            <h2 className="text-5xl font-black mb-4 tracking-tighter text-slate-800">Master Data Health</h2>
            <p className="text-slate-400 mb-16 text-lg font-medium">Select target master and upload source records to begin forensic audit.</p>
            
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-5">
                <select 
                   value={masterType} 
                   onChange={(e) => setMasterType(e.target.value)} 
                   className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-3xl px-8 py-5 font-black text-slate-700 outline-none focus:border-blue-500 focus:ring-4 ring-blue-50 transition-all appearance-none"
                >
                  <option>Vendor Master</option>
                  <option>Customer Master</option>
                  <option>Material Master</option>
                  <option>Plant Master</option> 
                </select>
                
                <label className="flex-[2] bg-white border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 rounded-3xl px-8 py-5 flex items-center justify-center cursor-pointer group transition-all">
                  <span className="font-black text-slate-400 group-hover:text-blue-600 truncate mr-3">{file ? file.name : "Select Source CSV"}</span>
                  <input type="file" className="hidden" onChange={handleFile} />
                </label>
              </div>
              
              {file && (
                <button onClick={runScan} className="w-full bg-slate-900 hover:bg-black text-white font-black py-6 rounded-[30px] shadow-2xl flex items-center justify-center gap-4 text-xl uppercase tracking-[0.2em] active:scale-95 transition-all animate-in slide-in-from-bottom-4">
                    <Zap size={24} fill="currentColor" /> Launch Forensic Engine
                </button>
              )}
            </div>
          </div>
        )}

        {/* DASHBOARD RESULTS SCREEN */}
        {loadingStep > 5 && data && (
          
          
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            {/* EXECUTIVE VIEW (Graphs) */}
            {view === 'executive' && (<>
            {/* 1. HEALTH HERO SECTION */}
            <div className="bg-white p-12 rounded-[50px] shadow-sm border border-slate-100 flex justify-between items-center relative overflow-hidden">
               <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-slate-50 rounded-full -mr-64 -mt-64 opacity-40"></div>
               <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="text-4xl font-black text-slate-900 tracking-tighter">{data.hero.title}</div>
                    <div className="w-4 h-4 rounded-full bg-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.6)]"></div>
                  </div>
                  <div className="flex items-center gap-10 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                     <span className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-full border border-slate-100 text-slate-500">
                        <FileText size={14} className="text-blue-600"/> {data.hero.file_name}
                     </span>
                     <span>Records: <span className="text-slate-800">{data.hero.processed}</span></span>
                     <span className="flex items-center gap-2">Clean: <span className="text-green-500">{data.hero.clean}</span></span>
                     <span className="flex items-center gap-2">Critical: <span className="text-red-500">{data.hero.critical}</span></span>
                  </div>
               </div>
               <div className="text-right relative z-10 bg-slate-50/50 p-8 rounded-[40px] border border-white">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Executive Health Score</div>
                  <div className="text-6xl font-black text-blue-600 tracking-tighter">{data.hero.percentage}%</div>
               </div>
            </div>

            {/* 2. AI SUMMARY & TASK RECOMMENDATIONS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Feature 5: AI Summary Paragraph */}
              <div className="lg:col-span-2 bg-white p-10 rounded-[45px] border border-blue-100 shadow-sm relative overflow-hidden group">
                <div className="flex items-center gap-4 mb-8">
                   <div className="bg-blue-600 p-2.5 rounded-2xl text-white shadow-lg"><FileText size={20}/></div>
                   <h3 className="text-2xl font-black text-slate-800 tracking-tight italic">🤖 AI Strategic Summary</h3>
                </div>
                <p className="text-slate-600 leading-relaxed font-bold text-xl mb-10 border-l-4 border-blue-100 pl-8">
                  {data.ai_narrative.story}
                </p>
                <div className="grid grid-cols-2 gap-5">
                   {data.ai_narrative.top_issues.map((issue, idx) => (
                     <div key={idx} className="flex items-center gap-4 p-5 bg-slate-50 rounded-[28px] border border-slate-100 group-hover:bg-white transition-all group-hover:shadow-md group-hover:scale-[1.02]">
                        <div className={`w-3 h-3 rounded-full ${
                          issue.color === 'red' ? 'bg-red-500' : 
                          issue.color === 'orange' ? 'bg-orange-500' : 
                          issue.color === 'yellow' ? 'bg-yellow-500' : 'bg-green-500'
                        } shadow-sm`}></div>
                        <span className="text-[10px] font-black text-slate-700 uppercase tracking-tighter">{issue.label}</span>
                     </div>
                   ))}
                </div>
              </div>

              {/* Feature 6: Priority Recommendations (To-Do List) */}
              <div className="bg-slate-900 p-10 rounded-[45px] text-white shadow-2xl shadow-slate-300 flex flex-col">
                 <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">AI Priority Tasks</h3>
                    <div className="px-3 py-1 bg-blue-600/20 text-blue-400 rounded-full text-[9px] font-black uppercase">Actionable</div>
                 </div>
                 <div className="space-y-5 flex-1">
                    {data.recommendations.map((rec, idx) => (
                      <div key={idx} className="p-6 bg-white/5 rounded-3xl border border-white/10 flex items-center justify-between group hover:bg-white/10 transition-all cursor-pointer">
                         <div className="space-y-1">
                            <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
                               <AlertCircle size={10}/> Priority {rec.priority}
                            </div>
                            <div className="text-sm font-bold text-slate-100 leading-tight">{rec.text}</div>
                         </div>
                         <button 
                           onClick={() => setView('audit')}
                           className="p-3 bg-white/10 rounded-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-blue-600"
                         >
                            <ChevronRight size={16}/>
                         </button>
                      </div>
                    ))}
                    {data.recommendations.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-48 opacity-20">
                            <CheckCircle size={48} className="mb-4"/>
                            <div className="font-bold">Database Healthy</div>
                        </div>
                    )}
                 </div>
                 <button onClick={bulkNotify} className="mt-8 w-full py-4 bg-white/10 border border-white/20 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-slate-900 transition-all">
                    Resolve All Criticals
                 </button>
              </div>
            </div>

            {/* 3. THE 8-CARD KPI GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Row 1 */}
              <StatCard label="Completeness" value={data.metrics.completeness.value} sub={data.metrics.completeness.subtitle} />
              
              <div className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 text-center">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Government Verification</div>
                <div className="text-3xl font-black text-slate-800">{data.metrics.verified.value}</div>
                <div className="text-[10px] text-blue-500 font-black mt-2 uppercase tracking-tighter flex items-center justify-center gap-1">
                  {data.metrics.verified_gst} GST <span className="text-slate-200 mx-1">|</span> {data.metrics.verified_pan} PAN VERIFIED
                </div>
              </div>
              
              <div 
                onClick={() => setView('duplicates')} 
                className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 text-center cursor-pointer hover:border-blue-500 hover:shadow-xl transition-all group"
              >
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 group-hover:text-blue-500">Duplicates ({data.metrics.duplicates.value})</div>
                <div className="text-xl font-black text-red-600 uppercase tracking-tighter">DRIVER: {data.metrics.duplicates.driver}</div>
                <div className="text-[9px] text-blue-500 font-bold mt-2 uppercase italic flex items-center justify-center gap-1">
                  <Filter size={10}/> {data.metrics.duplicates.subtitle}
                </div>
              </div>

              <div className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 text-center">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Primary Failure Risk</div>
                <div className="text-xl font-black text-red-600 truncate px-2 leading-tight uppercase tracking-tighter">{data.metrics.risk.value}</div>
                <div className="text-[10px] text-slate-500 font-black mt-2 uppercase">
                   {data.metrics.risk.subtitle}
                </div>
              </div>

              {/* Row 2 */}
              <StatCard 
                label="Bank Integrity" 
                value={data.metrics.bank.value} 
                sub={data.metrics.bank.subtitle} 
                onClick={() => setView('bank')} 
                isClickable={true} 
                colorClass={data.metrics.bank.value < data.hero.processed ? "text-amber-500" : "text-green-600"}
              />
              
              <StatCard 
                label="State Alignment" 
                value={data.metrics.location.value} 
                sub={data.metrics.location.subtitle} 
                onClick={() => setView('location')} 
                isClickable={true}
                colorClass={data.metrics.location.value < data.hero.processed ? "text-red-500" : "text-green-600"}
              />
              
              <StatCard 
                label="Logistic Integrity" 
                value={data.metrics.logistics.value} 
                sub={data.metrics.logistics.subtitle} 
                onClick={() => setView('logistics')} 
                isClickable={true}
                colorClass={data.metrics.logistics.value < data.hero.processed ? "text-amber-500" : "text-green-600"}
              />
              
              <div className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 text-center">
                 <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">System Reconciliation</div>
                 <div className="text-3xl font-black text-blue-600 italic">100%</div>
                 <div className="text-[10px] text-green-500 font-bold mt-2 uppercase flex items-center justify-center gap-1">
                    <ShieldCheck size={12}/> Live N-to-N Link
                 </div>
              </div>
            </div>

            {/* VIEW-SPECIFIC DRILLDOWNS */}
            
            
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 animate-in slide-in-from-bottom-8 duration-700">
                 <div className="bg-white p-12 rounded-[50px] border border-slate-100 shadow-sm relative overflow-hidden">
                    <div className="flex items-center justify-between mb-10">
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-3">
                            <BarChart3 size={18} className="text-blue-600"/> Systemic Failure Hotspots
                        </h3>
                        <div className="px-4 py-1.5 bg-red-50 text-red-600 rounded-full text-[10px] font-black uppercase">Top 5 Points</div>
                    </div>
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.analytics.validation_failures}>
                           <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f1f5f9" />
                           <XAxis dataKey="field" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#64748b'}} padding={{ left: 20, right: 20 }} />
                           <YAxis hide />
                           <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                           <Bar dataKey="count" fill="#3B82F6" radius={[10, 10, 0, 0]} barSize={40} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                 </div>

                 <div className="bg-white p-12 rounded-[50px] border border-slate-100 shadow-sm flex flex-col items-center">
                    <div className="w-full flex items-center justify-between mb-10">
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-3">
                            <PieIcon size={18} className="text-blue-600"/> Ecosystem Stability
                        </h3>
                    </div>
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie 
                            data={data.analytics.ecosystem} 
                            innerRadius={70} 
                            outerRadius={100} 
                            paddingAngle={8} 
                            dataKey="value"
                            stroke="none"
                          >
                            {data.analytics.ecosystem.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend verticalAlign="bottom" height={36} formatter={(value) => <span className="text-[10px] font-black text-slate-500 uppercase ml-2">{value}</span>} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                 </div>
              </div>
              {/* TIMELINE AND GEOSPATIAL MAP */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-10">
                  
                  {/* RISK TIMELINE */}
                  <div className="lg:col-span-1 bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                       <Activity size={16} className="text-blue-600"/> Risk Resolution Trend
                    </h3>
                    <div className="h-64">
                       <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={data.analytics.timeline}>
                             <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f1f5f9" />
                             <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                             <YAxis hide />
                             <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                             <Line type="monotone" dataKey="detected" stroke="#EF4444" strokeWidth={3} dot={{r: 4, fill: '#EF4444'}} />
                             <Line type="monotone" dataKey="fixed" stroke="#22C55E" strokeWidth={3} dot={{r: 4, fill: '#22C55E'}} />
                          </LineChart>
                       </ResponsiveContainer>
                    </div>
                    <div className="flex justify-between mt-4 px-2">
                       <div className="text-[9px] font-black text-red-500 uppercase">● Issues Detected</div>
                       <div className="text-[9px] font-black text-green-500 uppercase">● Issues Resolved</div>
                    </div>
                  </div>
                  {/* GEOSPATIAL GIS RISK RADAR */}
                  <div className="lg:col-span-2 bg-slate-900 rounded-[40px] shadow-2xl relative overflow-hidden h-[450px]">
                    <div className="absolute top-0 left-0 right-0 z-10 p-8 flex justify-between items-start pointer-events-none">
                       <div>
                          <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">Geospatial Risk Radar</h3>
                          <p className="text-slate-400 text-[10px] font-bold uppercase mt-1">GIS Model: Live Location Verification</p>
                       </div>
                       <div className="px-4 py-1.5 bg-blue-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest">
                          Google Maps API Active
                       </div>
                    </div>

                    <MapComponent mapPoints={data.analytics.map_points} />
                  </div>
                </div>
            </>)}

            {/* DUPLICATES VIEW */}
            {view === 'duplicates' && (
              <div className="bg-white rounded-[50px] border border-slate-200 overflow-hidden animate-in slide-in-from-right-12 duration-500 shadow-2xl">
                <div className="p-10 border-b bg-slate-50/50 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="bg-orange-500 p-3 rounded-2xl text-white shadow-lg"><Users size={24}/></div>
                    <div>
                        <h3 className="text-2xl font-black tracking-tight">Redundancy Comparison Audit</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Cross-referencing legal and financial fingerprints</p>
                    </div>
                  </div>
                  <button onClick={() => setView('executive')} className="group flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase transition-all hover:bg-black">
                    <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform"/> Return Home
                  </button>
                </div>
                <div className="p-10 space-y-10">
                  {data.metrics.duplicate_pairs.map((pair, idx) => (
                    <div key={idx} className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden border-orange-200 hover:shadow-2xl transition-all">
                      <div className="flex items-center justify-between p-8 bg-orange-50/30 border-b border-orange-100">
                        <div className="flex gap-12 items-center font-black text-slate-700">
                           <div className="flex flex-col">
                              <span className="text-[9px] text-orange-400 uppercase tracking-widest">{pair.id_a}</span>
                              <span className="text-lg">{pair.name_a}</span>
                           </div>
                           <div className="flex flex-col items-center">
                               <div className="w-10 h-[2px] bg-orange-200 mb-2"></div>
                               <Zap size={18} className="text-orange-500 fill-orange-500"/>
                           </div>
                           <div className="flex flex-col">
                              <span className="text-[9px] text-orange-400 uppercase tracking-widest">{pair.id_b}</span>
                              <span className="text-lg">{pair.name_b}</span>
                           </div>
                        </div>
                        <div className="px-6 py-2 bg-orange-500 text-white rounded-full text-xs font-black uppercase shadow-lg shadow-orange-100 tracking-widest">
                           {pair.confidence}% Fingerprint Match
                        </div>
                      </div>
                      
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                          <tr>
                            <th className="px-10 py-6 text-left">Audit Parameter</th>
                            <th className="px-10 py-6 text-left">Record: {pair.id_a}</th>
                            <th className="px-10 py-6 text-center">Score</th>
                            <th className="px-10 py-6 text-right">Record: {pair.id_b}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pair.comparison.map((row, i) => (
                            <tr key={i} className="border-t border-slate-50 hover:bg-slate-50/50 transition-colors">
                              <td className="px-10 py-5 font-black text-blue-600 uppercase text-[11px] tracking-tight">{row.field}</td>
                              <td className="px-10 py-5 text-slate-500 italic font-medium">{row.val_a || "—"}</td>
                              <td className="px-10 py-5 text-center">
                                <span className={`text-[11px] font-black px-3 py-1 rounded-lg ${row.score > 90 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-400'}`}>
                                  {row.score}%
                                </span>
                              </td>
                              <td className="px-10 py-5 text-right text-slate-500 italic font-medium">{row.val_b || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                  {data.metrics.duplicate_pairs.length === 0 && <div className="text-center py-32 flex flex-col items-center opacity-30"><ShieldCheck size={80} className="mb-4 text-green-500"/><div className="text-2xl font-black uppercase tracking-[0.4em]">Unique Database</div></div>}
                </div>
              </div>
            )}

            {/* AUDIT TRAIL VIEW */}
            {view === 'audit' && (
              <div className="bg-white rounded-[50px] border border-slate-200 shadow-xl overflow-hidden animate-in slide-in-from-bottom-12 duration-500">
                <div className="flex justify-between items-center p-12 border-b border-slate-50 bg-slate-50/20">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-600 p-3 rounded-2xl text-white shadow-lg"><Activity size={24}/></div>
                        <h3 className="text-2xl font-black tracking-tight">Forensic Audit Detail</h3>
                    </div>
                    <div className="flex gap-4">
                      <button onClick={bulkNotify} className="px-6 py-3 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-2 hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95"><Send size={16} /> Notify All</button>
                      <button className="px-6 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-2 shadow-lg transition-all active:scale-95"><Trash2 size={16} /> Resolve Clusters</button>
                    </div>
                </div>
                <div className="p-8 space-y-6 bg-[#F8FAFC]">
                  {data.records.map((rec, i) => (
                      <details key={i} className={`group bg-white rounded-[40px] border transition-all duration-500 ${rec.score < 100 ? 'border-red-300 shadow-red-50' : 'border-slate-100 hover:border-blue-200'}`}>
                        <summary className="flex justify-between items-center p-10 cursor-pointer list-none">
                          <div className="flex items-center gap-6">
                            <div className={`w-4 h-4 rounded-full ${rec.score === 100 ? 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.6)]' : rec.duplicate_confidence > 85 ? 'bg-yellow-500' : 'bg-red-500 animate-pulse'}`}></div>
                            <span className="text-xl font-black text-slate-800 tracking-tight">{rec.name}</span>
                            {rec.duplicate_confidence > 85 && (
                              <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-yellow-200 shadow-sm">
                                Duplicate Flagged
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-8">
                            <div className="text-right">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Trust Score</div>
                                <div className={`text-xl font-black ${rec.score === 100 ? 'text-green-500' : 'text-red-500'}`}>{rec.score}%</div>
                            </div>
                            <button 
                              onClick={(e) => { e.preventDefault(); axios.post(`http://127.0.0.1:8000/dispatch?record_id=${rec.record_id}`); alert(`Payload Dispatched for ${rec.name}`); }}
                              className="p-3 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-2xl transition-all"
                            >
                                <Send size={20} />
                            </button>
                            <div className="p-3 bg-slate-50 text-slate-300 rounded-2xl group-open:rotate-180 transition-all duration-500">
                                <ChevronRight size={20} />
                            </div>
                          </div>
                        </summary>
                        
                        <div className="px-12 pb-12 pt-4">
                           {/* FEATURE 1 & 2: ACTIONABLE FEEDBACK BOXES */}
                           <div className="space-y-4 mb-10">
                               {rec.details.filter(d => d.Status === "FAIL").map((fail, fIdx) => (
                                   <div key={fIdx} className="bg-red-50/50 border border-red-100 p-8 rounded-[32px] relative overflow-hidden text-left shadow-inner">
                                       <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500"></div>
                                       <div className="flex items-center gap-3 text-red-600 font-black text-xs uppercase mb-3 tracking-[0.2em]">
                                           <AlertCircle size={16}/> Why is this red?
                                       </div>
                                       <div className="text-slate-800 font-black text-lg mb-2 leading-tight">{fail.Observation}</div>
                                       <div className="text-slate-500 text-sm font-medium flex items-start gap-2">
                                           <div className="mt-1 flex-shrink-0 bg-blue-600 w-2 h-2 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.8)]"></div>
                                           <span className="font-black text-blue-600 uppercase text-[10px] whitespace-nowrap tracking-widest">Suggested Action:</span>
                                           {fail.Action}
                                       </div>
                                   </div>
                               ))}
                           </div>

                           <table className="w-full text-sm">
                              <thead className="bg-slate-50/80 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                 <tr><th className="px-8 py-5 text-left">Master Data Point</th><th className="px-8 py-5 text-left">Status</th><th className="px-8 py-5 text-right">Value in Record</th></tr>
                              </thead>
                              <tbody>
                                  {rec.details.map((d, idx) => (
                                      <tr key={idx} className="border-b border-slate-50 last:border-0 hover:bg-white transition-all group">
                                          <td className="px-8 py-5 font-black text-slate-600 uppercase text-[11px] group-hover:text-blue-600">{d['Field Name']}</td>
                                          <td className="px-8 py-5"><span className={`text-[10px] font-black px-3 py-1 rounded-xl shadow-sm ${d.Status === 'PASS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{d.Status}</span></td>
                                          <td className="px-8 py-5 text-right text-slate-500 font-bold font-mono text-xs">{d.Value || "—"}</td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                        </div>
                      </details>
                  ))}
                </div>
              </div>
            )}

            {/* BANK DRILLDOWN */}
            {view === 'bank' && (
              <div className="bg-white rounded-[50px] border border-slate-200 overflow-hidden animate-in zoom-in duration-500 shadow-2xl">
                  <div className="p-10 border-b bg-slate-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="bg-green-600 p-3 rounded-2xl text-white shadow-lg"><ShieldCheck size={24}/></div>
                        <h3 className="text-2xl font-black tracking-tight italic">Financial Integrity Portal</h3>
                    </div>
                    <button onClick={() => setView('executive')} className="bg-slate-900 text-white px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all hover:bg-black active:scale-95">Back</button>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                      <tr><th className="px-10 py-6 text-left">Record</th><th className="px-10 py-6 text-left">A/C Number</th><th className="px-10 py-6 text-left">IFSC / SWIFT</th><th className="px-10 py-6 text-center">Status</th></tr>
                    </thead>
                    <tbody>
                      {data.records.map((rec, i) => {
                        const isMissing = (!rec.bank_val || rec.bank_val === "nan" || rec.bank_val === "") || 
                                        (!rec.ifsc_val || rec.ifsc_val === "nan" || rec.ifsc_val === "");
                        let statusText = "VERIFIED", statusColor = "bg-green-100 text-green-600";
                        if (isMissing) { statusText = "MISSING DETAIL"; statusColor = "bg-amber-100 text-amber-600"; }
                        else if (!rec.bank_valid) { statusText = "INVALID FORMAT"; statusColor = "bg-red-100 text-red-600"; }

                        return (
                          <tr key={i} className="border-t border-slate-50 hover:bg-white transition-colors">
                            <td className="px-10 py-5 font-black text-slate-800 tracking-tight">{rec.name}</td>
                            <td className={`px-10 py-5 font-mono text-xs ${(!rec.bank_val || rec.bank_val === "nan") ? 'text-red-400 italic' : 'text-slate-600 font-bold'}`}>{rec.bank_val || "Missing"}</td>
                            <td className={`px-10 py-5 font-mono text-xs ${(!rec.ifsc_val || rec.ifsc_val === "nan") ? 'text-red-400 italic' : 'text-slate-600 font-bold'}`}>{rec.ifsc_val || "Missing"}</td>
                            <td className="px-10 py-5 text-center">
                              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${statusColor}`}>{statusText}</span>
                            </td>
                          </tr>
                        ); 
                      })}
                    </tbody>
                  </table>
              </div>
            )}

            {/* LOCATION DRILLDOWN */}
            {view === 'location' && (
              <div className="bg-white rounded-[50px] border border-slate-200 overflow-hidden animate-in slide-in-from-right-12 duration-500 shadow-2xl">
                <div className="p-10 border-b bg-slate-50/50 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="bg-blue-600 p-3 rounded-2xl text-white shadow-lg"><MapPin size={24}/></div>
                    <h3 className="text-2xl font-black tracking-tight">Geographic Triangulation Audit</h3>
                  </div>
                  <button onClick={() => setView('executive')} className="bg-slate-900 text-white px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-black transition-all">Back</button>
                </div>
                <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <tr><th className="px-10 py-6 text-left">Record</th><th className="px-10 py-6 text-left">Input State</th><th className="px-10 py-6 text-left">GST State</th><th className="px-10 py-6 text-left">Pincode State</th><th className="px-10 py-6 text-center">Score</th></tr>
                    </thead>
                    <tbody>
                      {data.records.map((rec, i) => (
                        <tr key={i} className="border-t border-slate-50 hover:bg-white transition-all">
                          <td className="px-10 py-5 font-black text-slate-800">{rec.name}</td>
                          <td className="px-10 py-5 text-slate-600 uppercase font-bold text-xs">{rec.details.find(d => d['Field Name'] === 'State')?.Value || 'N/A'}</td>
                          <td className={`px-10 py-5 font-black text-xs uppercase ${rec.location_details.gst_state.toLowerCase() === rec.details.find(d => d['Field Name'] === 'State')?.Value?.toLowerCase() ? 'text-green-600' : 'text-red-500'}`}>{rec.location_details.gst_state}</td>
                          <td className="px-10 py-5 text-slate-500 italic font-medium uppercase text-xs">{rec.location_details.pin_state} ({rec.pincode})</td>
                          <td className="px-10 py-5 text-center">
                              <span className={`text-[11px] font-black px-3 py-1 rounded-xl ${rec.location_details.final_score >= 80 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{rec.location_details.final_score}% TRUST</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                </table>
              </div>
            )}

            {/* LOGISTICS DRILLDOWN */}
            {view === 'logistics' && (
              <div className="bg-white rounded-[50px] border border-slate-200 overflow-hidden animate-in slide-in-from-bottom-12 duration-500 shadow-2xl">
                <div className="p-12 border-b bg-slate-50/50 flex justify-between items-center">
                   <div className="flex items-center gap-4">
                      <div className="bg-purple-600 p-3 rounded-2xl text-white shadow-lg"><Activity size={24}/></div>
                      <h3 className="text-2xl font-black tracking-tight">Geospatial Logistics Integrity</h3>
                   </div>
                   <button onClick={() => setView('executive')} className="bg-slate-900 text-white px-8 py-3 rounded-2xl text-xs font-black uppercase transition-all hover:bg-black">Back</button>
                </div>
                <div className="p-12 space-y-6">
                   <div className="p-6 bg-blue-50 text-blue-800 rounded-[32px] text-sm font-bold border border-blue-100 flex items-center gap-4 italic shadow-inner">
                      <Info size={32} className="flex-shrink-0"/>
                      Forensic Engine cross-checks physical GPS coordinates (Lat/Lon) against regional state centroids to detect "Phantom Factory" or "Ghost Vendor" fraud.
                   </div>
                   <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <tr><th className="px-10 py-6 text-left">Record Name</th><th className="px-10 py-6 text-left">GPS (Lat/Lon)</th><th className="px-10 py-6 text-left">Pincode Region</th><th className="px-10 py-6 text-center">Audit Result</th></tr>
                    </thead>
                    <tbody>
                      {data.records.map((rec, i) => (
                        <tr key={i} className="border-t border-slate-50 hover:bg-white transition-all">
                          <td className="px-10 py-5 font-black text-slate-800 uppercase tracking-tight text-xs">{rec.name}</td>
                          <td className="px-10 py-5 font-mono text-xs font-black text-slate-500">{rec.lat}, {rec.lon}</td>
                          <td className="px-10 py-5 text-slate-600 font-bold uppercase text-xs tracking-tighter">{rec.pincode} ({rec.location_details.pin_state})</td>
                          <td className="px-10 py-5 text-center">
                            <span className={`px-5 py-2 rounded-full text-[10px] font-black uppercase shadow-sm ${rec.geo_valid ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                              {rec.geo_valid ? 'Physical Authenticity Confirmed' : 'Region Mismatch Detected'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* CONFIGURATION */}
            {view === 'config' && (
               <div className="bg-white p-16 rounded-[60px] shadow-sm border border-slate-100 animate-in zoom-in duration-500">
                  <div className="flex items-center gap-6 mb-16">
                     <div className="bg-blue-50 p-4 rounded-[32px] text-blue-600 shadow-inner"><Sliders size={32}/></div>
                     <div>
                        <h2 className="text-3xl font-black tracking-tight">Governance Node Center</h2>
                        <p className="text-slate-400 font-bold text-sm uppercase tracking-widest mt-1">Real-time status of MDM validation threads</p>
                     </div>
                  </div>
                  <div className="grid grid-cols-2 gap-12">
                     <div className="space-y-6">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Active Engines</h3>
                        {['8-Validator Logic Core', 'NLP Duplicate Hashing', 'Govt Link Sandbox', 'Logistic GPS Sync'].map(label => (
                           <div key={label} className="flex items-center justify-between p-6 bg-slate-50 rounded-[32px] border border-slate-100 hover:bg-white hover:shadow-xl transition-all group">
                              <span className="text-sm font-black text-slate-600 group-hover:text-blue-600">{label}</span>
                              <div className="w-12 h-6 bg-green-500 rounded-full relative shadow-inner"><div className="absolute top-1 left-7 w-4 h-4 bg-white rounded-full shadow-lg"></div></div>
                           </div>
                        ))}
                     </div>
                     <div className="bg-blue-600 p-12 rounded-[50px] text-white flex flex-col justify-center shadow-2xl shadow-blue-200 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-10 opacity-10"><ShieldCheck size={120}/></div>
                        <ShieldCheck size={48} className="mb-6" />
                        <div className="font-black text-3xl mb-4 tracking-tighter">MDM Enterprise Sync</div>
                        <div className="text-blue-100 text-sm leading-relaxed font-bold opacity-80 uppercase tracking-widest">
                           Current Session: Healthy<br/>Nodes Active: 4 / 4<br/>Last Sync: Immediate
                        </div>
                        <button className="mt-10 bg-white text-blue-600 px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Flush Cache</button>
                     </div>
                  </div>
               </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function MapComponent({ mapPoints }) {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: "AIzaSyAkDCUU5JPMKeDC3wFcuylbeSWXPBbztuY" 
  });

  return isLoaded ? (
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center}
        zoom={5}
        options={{
            styles: lightMapStyle, 
            disableDefaultUI: false, // Shows zoom, street view, and city names
            mapTypeControl: true,    // Allows switching to Satellite/Terrain
            streetViewControl: false,
        }}
      >
        {mapPoints.map((point, index) => (
          <Marker 
            key={index} 
            position={{ lat: point.lat, lng: point.lon }} 
            icon={getMarkerIcon(point.risk)}
            title={point.name} 
            animation={window.google.maps.Animation.DROP} 
          />
        ))}
      </GoogleMap>
  ) : <div className="h-full flex items-center justify-center text-slate-500">Loading GIS Engine...</div>;
}

// Professional Dark Theme for the map to match your sidebar/dashboard
const darkMapStyle = [
  { "elementType": "geometry", "stylers": [{ "color": "#212121" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#757575" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#000000" }] }
];

const lightMapStyle = [
  {
    "featureType": "water",
    "elementType": "geometry",
    "stylers": [{ "color": "#a2daf2" }] // Classic blue water
  },
  {
    "featureType": "landscape",
    "elementType": "geometry",
    "stylers": [{ "color": "#f5f5f5" }] // Natural light land
  },
  {
    "featureType": "administrative.country",
    "elementType": "geometry.stroke",
    "stylers": [{ "color": "#000000" }, { "weight": 1 }] // Clear national boundaries
  },
  {
    "featureType": "administrative.province",
    "elementType": "geometry.stroke",
    "stylers": [{ "color": "#808080" }, { "weight": 0.5 }] // Clear state boundaries
  }
];