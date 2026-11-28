/** The silver name at the top of the big card. */
export const BigCardTitle: React.FC<{ children: string }> = ({ children }) => (
  <h2 className="text-silver text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight mt-1">{children}</h2>
);
