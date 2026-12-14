import React, { useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigationType } from 'react-router-dom';

export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigation = useNavigationType();

  // A guide opened from the footer should start at the heading. Keep back/forward
  // restoration and in-page links under browser control.
  useLayoutEffect(() => {
    if (navigation === 'PUSH' && !location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.hash, navigation]);

  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="w-full flex-1 flex flex-col"
    >
      {children}
    </motion.div>
  );
};
