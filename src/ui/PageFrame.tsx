/** The page every screen sits in: its margins, type and column. */
export const PageFrame: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`min-h-screen text-ink py-6 md:py-12 px-6 md:px-12 lg:px-20 font-sans-main flex flex-col transition-colors duration-300 max-sm:pb-20 ${className}`}>
    {children}
  </div>
);
