
import React, { useState, useEffect, useMemo } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import GuideCard from './components/GuideCard';
import { Client, TaxGuide, User, GuideCategory } from './types';
import { extractGuideData } from './services/geminiService';
import { databaseService } from './services/databaseService';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('contaflow_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [guides, setGuides] = useState<TaxGuide[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // UI States
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [showAddClient, setShowAddClient] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState<TaxGuide | null>(null);
  const [notification, setNotification] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  // Initial Data Load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [loadedClients, loadedGuides] = await Promise.all([
          databaseService.getClients(),
          databaseService.getGuides()
        ]);
        setClients(loadedClients);
        setGuides(loadedGuides);
      } finally {
        setIsLoading(false);
      }
    };
    if (currentUser) loadData();
    else setIsLoading(false);
  }, [currentUser]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (email.toLowerCase() === 'admin@damian.com.br' && password === 'admin') {
      const admin = { id: '0', name: 'Damian Gestor', role: 'admin' as const, email };
      setCurrentUser(admin);
      localStorage.setItem('contaflow_user', JSON.stringify(admin));
      showToast('Acesso administrativo concedido');
      return;
    }

    const client = clients.find(c => c.email.toLowerCase() === email.toLowerCase() && c.password === password);
    if (client) {
      setCurrentUser(client);
      localStorage.setItem('contaflow_user', JSON.stringify(client));
      showToast(`Bem-vindo, ${client.name}`);
    } else {
      showToast('E-mail ou senha incorretos', 'error');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('contaflow_user');
    showToast('Sessão encerrada');
  };

  const handleAddClientManual = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newClient: Client = {
      id: Date.now().toString(),
      name: formData.get('name') as string,
      cnpj: formData.get('cnpj') as string,
      email: formData.get('email') as string,
      role: 'client',
      password: (formData.get('password') as string) || '123'
    };

    setIsSyncing(true);
    await databaseService.saveClient(newClient);
    setClients(prev => [...prev, newClient]);
    setIsSyncing(false);
    setShowAddClient(false);
    showToast(`Cliente cadastrado!`);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (currentUser?.role !== 'admin') return;
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadProgress('Lendo guia...');

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setUploadProgress('IA DAMIAN Analisando...');
      const extracted = await extractGuideData(base64, file.type);
      
      if (extracted) {
        let client = clients.find(c => c.cnpj.replace(/\D/g, '') === extracted.cnpj.replace(/\D/g, ''));
        if (!client) {
          const newClient: Client = {
            id: Date.now().toString(),
            name: extracted.entityName,
            cnpj: extracted.cnpj,
            email: `${extracted.entityName.toLowerCase().replace(/\s/g, '').substring(0,8)}@portal.com`,
            role: 'client',
            password: '123'
          };
          await databaseService.saveClient(newClient);
          setClients(prev => [...prev, newClient]);
          client = newClient;
        }

        const newGuide: TaxGuide = {
          id: Math.random().toString(36).substr(2, 9),
          clientId: client.id,
          month: extracted.dueDate.substring(0, 7),
          type: extracted.type,
          category: extracted.category,
          dueDate: extracted.dueDate,
          value: extracted.value,
          status: 'pending',
          fileName: file.name,
          extractedAt: new Date().toISOString()
        };

        await databaseService.saveGuide(newGuide);
        setGuides(prev => [newGuide, ...prev]);
        showToast('Guia processada com sucesso');
      } else {
        showToast('Erro ao processar guia', 'error');
      }
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const updateGuideStatus = async (id: string, status: TaxGuide['status']) => {
    setIsSyncing(true);
    await databaseService.updateGuideStatus(id, status);
    setGuides(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    setIsSyncing(false);
  };

  const filteredGuides = useMemo(() => {
    let list = guides;
    if (currentUser?.role === 'client') list = list.filter(g => g.clientId === currentUser.id);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(g => g.type.toLowerCase().includes(q) || clients.find(c => c.id === g.clientId)?.name.toLowerCase().includes(q));
    }
    return list;
  }, [guides, currentUser, searchQuery, clients]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6">
        <h1 className="text-4xl font-logo-main text-white mb-4 animate-pulse uppercase tracking-tighter">DAMIAN</h1>
        <div className="w-12 h-1 bg-[#B8860B] animate-pulse rounded-full"></div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-black"></div>
        <div className="absolute bottom-0 left-0 w-full h-1 bg-[#B8860B]"></div>
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-6xl font-logo-main text-black leading-none uppercase">DAMIAN</h1>
            <p className="font-tagline text-slate-400 mt-2 tracking-[0.2em] font-bold">PORTAL CORPORATIVO</p>
          </div>
          <div className="bg-white p-10 rounded-[2rem] shadow-xl border border-slate-100">
            <form onSubmit={handleLogin} className="space-y-5">
              <input name="email" type="email" required className="w-full px-6 py-4 rounded-2xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-black transition-all" placeholder="E-mail" />
              <input name="password" type="password" required className="w-full px-6 py-4 rounded-2xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-black transition-all" placeholder="Senha" />
              <button type="submit" className="w-full bg-black hover:bg-slate-800 text-white font-bold py-5 rounded-2xl transition-all uppercase tracking-widest text-xs">Entrar</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <Layout user={currentUser} onLogout={handleLogout}>
        {isSyncing && (
          <div className="fixed top-4 right-4 z-[100] bg-black text-white px-4 py-2 rounded-full text-[10px] font-bold flex items-center gap-2 shadow-xl animate-bounce">
            <span className="w-1.5 h-1.5 bg-[#B8860B] rounded-full"></span> SINCRONIZANDO
          </div>
        )}
        
        {notification && (
          <div className={`fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] px-8 py-4 rounded-3xl shadow-2xl text-white font-bold text-xs uppercase tracking-widest animate-in slide-in-from-bottom duration-300 ${notification.type === 'error' ? 'bg-rose-600' : 'bg-black'}`}>
            {notification.msg}
          </div>
        )}

        <Routes>
          <Route path="/" element={
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Documentos</p>
                  <p className="text-3xl font-black text-slate-900 mt-1">{filteredGuides.length}</p>
                </div>
                <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Pendentes</p>
                  <p className="text-3xl font-black text-amber-600 mt-1">{filteredGuides.filter(g => g.status === 'pending').length}</p>
                </div>
                <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Sincronização</p>
                  <p className="text-3xl font-black text-slate-900 mt-1">Nuvem</p>
                </div>
              </div>

              {currentUser.role === 'admin' && (
                <div className="bg-black rounded-[2rem] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 border-b-4 border-[#B8860B]">
                  <div>
                    <h3 className="text-xl font-bold">Anexar Nova Guia</h3>
                    <p className="text-slate-400 text-xs">O sistema identificará o cliente automaticamente.</p>
                  </div>
                  <div className="relative group">
                    <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" disabled={isUploading} accept="application/pdf,image/*" />
                    <button className={`px-10 py-4 bg-[#B8860B] text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-xl shadow-[#B8860B]/20 ${isUploading ? 'opacity-50' : ''}`}>
                      {isUploading ? uploadProgress : 'Anexar Documento'}
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-xl font-bold">Fluxo Documental</h3>
                  <input type="text" placeholder="Pesquisar..." className="px-5 py-2 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:bg-white text-xs w-48" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredGuides.map(guide => (
                    <div key={guide.id} onClick={() => setSelectedGuide(guide)} className="cursor-pointer">
                      <GuideCard 
                        guide={guide} 
                        showAdminActions={currentUser.role === 'admin'}
                        clientName={clients.find(c => c.id === guide.clientId)?.name || 'Cliente'}
                        onStatusChange={(id, status) => updateGuideStatus(id, status)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          } />
          <Route path="/clientes" element={
            <div className="space-y-6">
              <div className="bg-white p-8 rounded-[2rem] border border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold">Gestão de Clientes</h3>
                <button onClick={() => setShowAddClient(true)} className="bg-black text-white px-6 py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all">+ Novo</button>
              </div>
              <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Empresa</th>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Acesso</th>
                      <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map(client => (
                      <tr key={client.id} className="border-b border-slate-50 last:border-0">
                        <td className="px-8 py-6">
                          <p className="font-bold text-slate-900">{client.name}</p>
                          <p className="text-[10px] font-mono text-slate-400">{client.cnpj}</p>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-xs font-medium text-slate-600">{client.email}</p>
                        </td>
                        <td className="px-8 py-6 text-right text-[10px] font-bold text-[#B8860B] cursor-pointer uppercase">Ver Perfil</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          } />
        </Routes>

        {showAddClient && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setShowAddClient(false)}>
            <div className="bg-white rounded-[2.5rem] p-10 max-w-md w-full shadow-2xl animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
              <h4 className="text-2xl font-bold mb-6">Novo Cadastro</h4>
              <form onSubmit={handleAddClientManual} className="space-y-4">
                <input name="name" required className="w-full px-5 py-3 rounded-xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-black" placeholder="Razão Social" />
                <input name="cnpj" required className="w-full px-5 py-3 rounded-xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-black" placeholder="CNPJ" />
                <input name="email" type="email" required className="w-full px-5 py-3 rounded-xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-black" placeholder="E-mail" />
                <button type="submit" className="w-full bg-black text-white font-bold py-4 rounded-xl text-[10px] uppercase tracking-widest mt-4">Confirmar</button>
              </form>
            </div>
          </div>
        )}

        {selectedGuide && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end md:items-center justify-center" onClick={() => setSelectedGuide(null)}>
            <div className="bg-white w-full md:max-w-md rounded-t-[3rem] md:rounded-[3rem] p-10 animate-in slide-in-from-bottom duration-300" onClick={e => e.stopPropagation()}>
              <div className="w-12 h-1 bg-slate-100 mx-auto mb-8 rounded-full md:hidden"></div>
              <h4 className="text-2xl font-black mb-6">{selectedGuide.type}</h4>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-400 text-xs">Vencimento</span>
                  <span className="font-bold text-sm">{new Date(selectedGuide.dueDate).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-400 text-xs">Valor</span>
                  <span className="font-black text-xl">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedGuide.value)}</span>
                </div>
              </div>
              <button className="w-full bg-black text-white font-bold py-5 rounded-2xl text-[10px] uppercase tracking-widest shadow-xl">Baixar Documento PDF</button>
            </div>
          </div>
        )}
      </Layout>
    </HashRouter>
  );
};

export default App;
