import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User as UserIcon } from 'lucide-react';

export const AccountPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
      <h1 className="text-2xl md:text-3xl font-extrabold text-txt-primary tracking-tight mb-2">Account Settings</h1>
      <p className="text-txt-secondary text-sm mb-8">Manage your personal profile details and security settings</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl bg-surface-1 border border-app-border md:col-span-1 text-center">
          <div className="w-20 h-20 rounded-full bg-accent-soft text-accent border border-accent/30 flex items-center justify-center text-2xl font-bold mx-auto mb-4">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <h2 className="text-lg font-bold text-txt-primary">{user?.full_name || 'User'}</h2>
          <p className="text-txt-secondary text-xs mt-0.5">{user?.email || ''}</p>
          <div className="inline-block mt-4 px-2.5 py-1 rounded-full bg-surface-2 text-accent text-[11px] font-semibold border border-app-border uppercase tracking-wider">
            {user?.role || 'user'} Account
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-surface-1 border border-app-border md:col-span-2 space-y-6">
          <h3 className="text-base font-bold text-txt-primary flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-accent" />
            <span>Profile Details</span>
          </h3>

          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-txt-secondary mb-1">Full Name</label>
              <input
                type="text"
                disabled
                value={user?.full_name || ''}
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-2 border border-app-border text-txt-primary text-sm focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-txt-secondary mb-1">Email Address</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-2 border border-app-border text-txt-primary text-sm focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
