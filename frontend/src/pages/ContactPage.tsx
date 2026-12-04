import React, { useState } from 'react';
import { Mail, Send, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent-soft text-accent mb-3">
          <Mail className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">Get in Touch</h1>
        <p className="text-txt-secondary text-sm mt-1">Have feedback, questions, or feature requests? We'd love to hear from you.</p>
      </div>

      <div className="glass-card p-6 md:p-8 rounded-2xl bg-surface-1 border border-app-border">
        {submitted ? (
          <div className="text-center py-8 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
            <h3 className="text-xl font-bold text-txt-primary">Message Received!</h3>
            <p className="text-txt-secondary text-sm">Thank you for reaching out. We will get back to you shortly.</p>
            <button
              onClick={() => setSubmitted(false)}
              className="mt-4 px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 text-txt-primary text-xs font-semibold cursor-pointer"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-txt-secondary mb-1">Your Name</label>
              <input
                type="text"
                required
                placeholder="Jane Doe"
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-2 border border-app-border text-txt-primary placeholder:text-txt-tertiary text-sm focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-txt-secondary mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="jane@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-2 border border-app-border text-txt-primary placeholder:text-txt-tertiary text-sm focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-txt-secondary mb-1">Message</label>
              <textarea
                required
                rows={4}
                placeholder="How can we help you?"
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-2 border border-app-border text-txt-primary placeholder:text-txt-tertiary text-sm focus:outline-none focus:border-accent resize-none"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-accent/20"
            >
              <Send className="w-4 h-4" />
              <span>Send Message</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
