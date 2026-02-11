
import React from 'react';
import { TaxGuide } from '../types';

interface GuideCardProps {
  guide: TaxGuide;
  clientName: string;
  showAdminActions?: boolean;
  onStatusChange?: (id: string, status: TaxGuide['status']) => void;
}

const GuideCard: React.FC<GuideCardProps> = ({ guide, clientName, showAdminActions, onStatusChange }) => {
  const statusColors = {
    pending: 'bg-amber-50 text-amber-700 border-amber-100',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    overdue: 'bg-rose-50 text-rose-700 border-rose-100',
  };

  const statusLabels = {
    pending: 'Pendente',
    paid: 'Pago',
    overdue: 'Atrasado',
  };

  const categoryColors = {
    imposto: 'bg-slate-900 text-white border-slate-800',
    taxa: 'bg-slate-100 text-slate-600 border-slate-200',
    contribuicao: 'bg-[#B8860B] text-white border-[#B8860B]',
    outros: 'bg-slate-50 text-slate-400 border-slate-100',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all flex flex-col h-full group">
      <div className="flex justify-between items-start mb-5">
        <div>
          <div className="flex gap-2 items-center mb-2">
            <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${categoryColors[guide.category]}`}>
              {guide.category}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">| {guide.type}</span>
          </div>
          <h3 className="font-bold text-xl text-slate-900 leading-tight group-hover:text-[#B8860B] transition-colors">{clientName}</h3>
        </div>
        <span className={`text-[10px] px-3 py-1.5 rounded-full border font-bold uppercase tracking-tight ${statusColors[guide.status]}`}>
          {statusLabels[guide.status]}
        </span>
      </div>
      
      <div className="space-y-3 mb-8 flex-grow">
        <div className="flex justify-between text-sm py-2 border-b border-slate-50">
          <span className="text-slate-400 font-medium">Período Fiscal</span>
          <span className="font-bold text-slate-800">{guide.month}</span>
        </div>
        <div className="flex justify-between text-sm py-2 border-b border-slate-50">
          <span className="text-slate-400 font-medium">Vencimento</span>
          <span className="font-bold text-slate-800">{new Date(guide.dueDate).toLocaleDateString('pt-BR')}</span>
        </div>
        <div className="flex justify-between text-sm py-2">
          <span className="text-slate-400 font-medium">Valor Total</span>
          <span className="text-lg font-black text-slate-900">
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(guide.value)}
          </span>
        </div>
      </div>

      <div className="flex gap-3">
        {showAdminActions && onStatusChange ? (
          <button 
            onClick={() => onStatusChange(guide.id, guide.status === 'paid' ? 'pending' : 'paid')}
            className={`flex-1 text-xs font-bold uppercase tracking-widest py-3 rounded-2xl transition-all ${
              guide.status === 'paid' 
              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' 
              : 'bg-slate-900 text-white hover:bg-black shadow-lg shadow-slate-200'
            }`}
          >
            {guide.status === 'paid' ? 'Reverter Status' : 'Validar Pagamento'}
          </button>
        ) : (
          <button 
            className="flex-1 text-xs font-bold uppercase tracking-widest py-3 bg-slate-900 text-white rounded-2xl hover:bg-black transition-all shadow-lg shadow-slate-200"
          >
            Download Documento
          </button>
        )}
        <button className="w-12 h-12 bg-slate-50 text-slate-600 rounded-2xl hover:bg-[#B8860B] hover:text-white transition-all flex items-center justify-center text-xl shadow-sm">
          👁️
        </button>
      </div>
    </div>
  );
};

export default GuideCard;
