import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const Input: React.FC<InputProps> = ({ label, className = '', ...props }) => {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-bold ml-1 uppercase tracking-widest">{label}</label>}
      <input
        className={`px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent neo-brutal-shadow-sm transition-all ${className}`}
        {...props}
      />
    </div>
  );
};

export default Input;
