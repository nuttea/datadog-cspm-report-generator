import React from 'react';

interface UserProfileProps {
  user: {
    id?: string;
    name?: string;
    email?: string;
  } | null;
  className?: string;
}

export default function UserProfile({ user, className = '' }: UserProfileProps) {
  if (!user || !user.email) {
    return null;
  }

  // Get initials from name or email
  const getInitials = () => {
    if (user.name) {
      return user.name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return 'U';
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* User Avatar */}
      <div className="relative">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-datadog-purple to-datadog-pink flex items-center justify-center text-white font-semibold text-sm shadow-lg">
          {getInitials()}
        </div>
        {/* Online indicator */}
        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-datadog-navy"></div>
      </div>

      {/* User Info */}
      <div className="flex flex-col text-left">
        {user.name && (
          <span className="text-sm font-semibold text-slate-100">
            {user.name}
          </span>
        )}
        <span className="text-xs text-slate-400">
          {user.email}
        </span>
      </div>
    </div>
  );
}

// Compact version for mobile/small spaces
interface UserProfileCompactProps {
  user: {
    id?: string;
    name?: string;
    email?: string;
  } | null;
  className?: string;
  showTooltip?: boolean;
}

export function UserProfileCompact({ user, className = '', showTooltip = true }: UserProfileCompactProps) {
  if (!user || !user.email) {
    return null;
  }

  // Get initials from name or email
  const getInitials = () => {
    if (user.name) {
      return user.name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return 'U';
  };

  const title = showTooltip
    ? `${user.name || 'User'}\n${user.email}`
    : undefined;

  return (
    <div className={`relative group ${className}`} title={title}>
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-datadog-purple to-datadog-pink flex items-center justify-center text-white font-semibold text-sm shadow-lg cursor-pointer transition-transform hover:scale-110">
        {getInitials()}
      </div>
      {/* Online indicator */}
      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-datadog-navy"></div>

      {/* Tooltip on hover */}
      {showTooltip && (
        <div className="absolute right-0 top-full mt-2 hidden group-hover:block z-50 w-max">
          <div className="bg-datadog-navy border border-datadog-purple/30 rounded-lg shadow-xl p-3">
            {user.name && (
              <div className="text-sm font-semibold text-slate-100 mb-1">
                {user.name}
              </div>
            )}
            <div className="text-xs text-slate-400">
              {user.email}
            </div>
            <div className="mt-2 pt-2 border-t border-slate-700">
              <div className="text-xs text-slate-500">
                Authenticated via IAP
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


