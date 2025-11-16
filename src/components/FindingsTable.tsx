
import React from 'react';
import { Finding } from '../types';

interface FindingsTableProps {
  findings: Finding[];
}

const FindingsTable: React.FC<FindingsTableProps> = ({ findings }) => {
  if (findings.length === 0) {
    return null;
  }

  return (
    <div className="mt-8">
      <h2 className="text-xl font-semibold text-white mb-4">
        All Findings <span className="text-scg-orange">({findings.length.toLocaleString()})</span>
      </h2>
      <p className="text-sm text-slate-300 mb-3">Scroll through the table to view all findings. Click <span className="text-scg-orange font-semibold">"Generate Report"</span> above to create a detailed report.</p>
      <div className="rounded-lg shadow-lg bg-white/5 backdrop-blur-sm border border-scg-blue/20 overflow-hidden">
        <div className="overflow-x-auto overflow-y-auto max-h-[600px]">
          <table className="min-w-full divide-y divide-scg-blue/20">
            <thead className="bg-scg-navy sticky top-0 z-10">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-scg-blue uppercase tracking-wider">Rule / Title</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-scg-blue uppercase tracking-wider">Resource</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-scg-blue uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-scg-blue uppercase tracking-wider">Compliance Tags</th>
              </tr>
            </thead>
            <tbody className="bg-scg-dark/50 divide-y divide-scg-blue/10">
              {findings.map((f, idx) => (
                <tr key={f.id} className="hover:bg-scg-navy/50 transition-colors duration-150">
                  <td className="px-6 py-4 text-sm font-medium text-slate-100 max-w-md">
                    <div className="truncate" title={f.attributes.rule.name}>
                      {f.attributes.rule.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-200 max-w-xs">
                    <div className="truncate" title={`${f.attributes.resource} (${f.attributes.resource_type})`}>
                      {f.attributes.resource}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {f.attributes.resource_type}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${
                      f.attributes.status === 'high' ? 'bg-red-500/20 text-red-400 border border-red-500/50' : 
                      f.attributes.status === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50' :
                      f.attributes.status === 'low' ? 'bg-scg-blue/20 text-scg-blue border border-scg-blue/50' :
                      'bg-slate-500/20 text-slate-400 border border-slate-500/50'
                    }`}>
                      {f.attributes.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-300 max-w-sm">
                    <div className="truncate" title={(f.attributes.tags || []).join(', ')}>
                      {(f.attributes.tags || []).filter(t => t.startsWith('framework:')).map(t => t.replace('framework:', '').toUpperCase()).join(', ') || 'No frameworks tagged'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FindingsTable;
