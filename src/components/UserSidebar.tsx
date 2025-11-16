import React from 'react';

interface UserInfo {
  id?: string;
  name?: string;
  email?: string;
}

interface UserSidebarProps {
  user: UserInfo | null;
  isOpen: boolean;
  onClose: () => void;
}

export function UserSidebar({ user, isOpen, onClose }: UserSidebarProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed right-0 top-0 h-full w-80 bg-gradient-to-b from-datadog-navy to-slate-900 border-l border-datadog-purple/30 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out">
        {/* Header */}
        <div className="p-6 border-b border-datadog-purple/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">User Profile</h2>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Close sidebar"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* User Avatar */}
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-datadog-purple to-purple-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg mb-3">
              {user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'}
            </div>
            <div className="text-center">
              <p className="text-white font-semibold text-lg">{user?.name || 'Unknown User'}</p>
              <p className="text-slate-400 text-sm mt-1">{user?.email || 'No email available'}</p>
            </div>
          </div>
        </div>

        {/* User Details */}
        <div className="p-6 space-y-6">
          {/* Authentication Status */}
          <div className="bg-white/5 rounded-lg p-4 border border-datadog-purple/20">
            <div className="flex items-center mb-3">
              <svg className="w-5 h-5 text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-sm font-semibold text-slate-200">Authentication</h3>
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 rounded-full bg-green-400 mr-2 animate-pulse"></div>
              <span className="text-sm text-slate-300">Authenticated via IAP</span>
            </div>
          </div>

          {/* User ID */}
          {user?.id && (
            <div className="bg-white/5 rounded-lg p-4 border border-datadog-purple/20">
              <div className="flex items-center mb-2">
                <svg className="w-5 h-5 text-datadog-purple mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                </svg>
                <h3 className="text-sm font-semibold text-slate-200">User ID</h3>
              </div>
              <p className="text-xs text-slate-400 font-mono break-all">{user.id}</p>
            </div>
          )}

          {/* Email */}
          {user?.email && (
            <div className="bg-white/5 rounded-lg p-4 border border-datadog-purple/20">
              <div className="flex items-center mb-2">
                <svg className="w-5 h-5 text-datadog-purple mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <h3 className="text-sm font-semibold text-slate-200">Email</h3>
              </div>
              <p className="text-sm text-slate-300 break-all">{user.email}</p>
            </div>
          )}

          {/* Session Info */}
          <div className="bg-white/5 rounded-lg p-4 border border-datadog-purple/20">
            <div className="flex items-center mb-3">
              <svg className="w-5 h-5 text-datadog-purple mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <h3 className="text-sm font-semibold text-slate-200">Session</h3>
            </div>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Provider:</span>
                <span className="text-slate-300">Google Cloud IAP</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="text-green-400">Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-datadog-purple/20 bg-gradient-to-t from-slate-950/50">
          <div className="text-center text-xs text-slate-500">
            <p>Secured by Google Cloud</p>
            <p className="mt-1">Identity-Aware Proxy</p>
          </div>
        </div>
      </div>
    </>
  );
}

export default UserSidebar;

