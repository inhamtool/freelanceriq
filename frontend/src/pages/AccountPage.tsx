import React from 'react';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { User as UserIcon } from 'lucide-react';

export const AccountPage: React.FC = () => {
  usePageMeta('Account — FreelancerIQ', 'View your FreelancerIQ account identity.');
  const { user } = useAuth();

  return (
    <div className="max-w-4xl mx-auto w-full px-4 md:px-8 py-12">
      <h1 className="text-2xl md:text-3xl font-bold text-txt-primary tracking-tight mb-2">Account</h1>
      <p className="text-txt-secondary text-sm mb-8">Your signed-in FreelancerIQ identity (read-only)</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="iq-card p-6 md:col-span-1 text-center">
          <div className="w-20 h-20 rounded-full bg-primary-soft text-primary-text border border-primary/25 flex items-center justify-center text-2xl font-bold mx-auto mb-4">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <h2 className="text-lg font-bold text-txt-primary">{user?.full_name || 'User'}</h2>
          <p className="text-txt-secondary text-xs mt-0.5">{user?.email || ''}</p>
          <div className="inline-block mt-4 px-2.5 py-1 rounded-full bg-surface-2 text-primary-text text-[11px] font-semibold border border-app-border uppercase tracking-wider">
            {user?.role || 'user'} Account
          </div>
        </div>

        <div className="iq-card p-6 md:col-span-2 space-y-6">
          <h3 className="text-base font-bold text-txt-primary flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-primary-text" />
            <span>Identity Details</span>
          </h3>

          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">Full Name</dt>
              <dd className="mt-1 text-txt-primary font-medium">{user?.full_name || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">Email Address</dt>
              <dd className="mt-1 text-txt-primary font-medium">{user?.email || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};
