import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  fullWidth?: boolean;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "px-6 py-2 font-bold border-2 border-black transition-all duration-200 outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-[#a5f3fc] text-black hover:bg-[#67e8f9] neo-brutal-shadow neo-brutal-shadow-hover active:neo-brutal-shadow-active",
    secondary: "bg-white text-black hover:bg-gray-50 neo-brutal-shadow neo-brutal-shadow-hover active:neo-brutal-shadow-active",
    danger: "bg-[#fca5a5] text-black hover:bg-[#f87171] neo-brutal-shadow neo-brutal-shadow-hover active:neo-brutal-shadow-active",
    ghost: "bg-transparent border-transparent hover:bg-gray-100/50 text-black",
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
