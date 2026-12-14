import React from 'react';
import { NavLink } from 'react-router-dom';
import { Briefcase, Sparkles } from 'lucide-react';
import { LinkedInIcon } from './icons/LinkedInIcon';

export const WorkspaceSwitcher: React.FC = () => {
  const tools = [
    {
      to: '/linkedin',
      label: 'LinkedIn Optimizer',
      icon: LinkedInIcon,
      activeClass: 'bg-linkedin-soft text-linkedin border-linkedin-border',
    },
    {
      to: '/fiverr',
      label: 'Fiverr Gig Analyzer',
      icon: Sparkles,
      activeClass: 'bg-fiverr-soft text-fiverr border-fiverr-border',
    },
    {
      to: '/upwork',
      label: 'Upwork Profile Analyzer',
      icon: Briefcase,
      activeClass: 'bg-upwork-soft text-upwork border-upwork-border',
    },
  ];

  return (
    <nav aria-label="Platform analyzers" className="flex flex-wrap items-center justify-center gap-2">
      {tools.map((tool) => {
        const Icon = tool.icon;
        return (
          <NavLink
            key={tool.to}
            to={tool.to}
            className={({ isActive }) =>
              `iq-btn min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 ${
                isActive
                  ? tool.activeClass
                  : 'bg-surface-1 border-app-border text-txt-secondary hover:text-txt-primary hover:bg-surface-2'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{tool.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
