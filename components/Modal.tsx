import React from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md border-4 border-black neo-brutal-shadow p-6 relative animate-bounce-in">
        <button 
          onClick={onClose}
          className="absolute top-2 right-2 text-2xl font-bold hover:text-red-500 w-8 h-8 flex items-center justify-center border-2 border-transparent hover:border-black rounded-full"
        >
          &times;
        </button>
        <h2 className="text-2xl font-marker mb-6 border-b-2 border-black pb-2">{title}</h2>
        {children}
      </div>
    </div>
  );
};

export default Modal;
