export default function Modal({ title, onClose, children }) {
  return (
    <div className="overlay no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn small ghost" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
