/** The dimmed page behind a list that has come up from the bottom of a phone (global.css, `.phone-sheet`). Unseen on wider screens. */
export const PhoneBackdrop: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div aria-hidden className="phone-backdrop" onClick={(e) => { e.stopPropagation(); onClose(); }} />
);
