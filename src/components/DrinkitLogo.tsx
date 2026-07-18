import React from 'react';

interface LogoProps {
  className?: string;
  iconClassName?: string;
  sizeClassName?: string; // e.g. "text-xl", "text-4xl"
}

export function BottleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={`${className} inline-block`}
      style={{ verticalAlign: 'baseline', transform: 'translateY(-0.05em)' }}
    >
      {/* Sleek outline of a beer bottle */}
      <path d="M9.5 2h5v4c0 .8-.3 1.5-.8 2.2L12 11v11H8V11l-1.7-2.8c-.5-.7-.8-1.4-.8-2.2V2h4z" fill="currentColor" fillOpacity="0.15" />
      <path d="M9.5 2h5v3.5c0 .6-.2 1.1-.5 1.6L12 9.5V22H8V9.5l-2-2.4c-.3-.5-.5-1-.5-1.6V2h4z" />
      <path d="M7.5 14h5" />
      <path d="M7.5 18h5" />
    </svg>
  );
}

export default function DrinkitLogo({ 
  className = "font-extrabold font-display tracking-tight text-white", 
  iconClassName = "text-brand-accent",
  sizeClassName = "text-xl" 
}: LogoProps) {
  // We'll construct the word "drinkit" with custom bottle icons replacing the "i"s.
  // "dr" + bottle + "nk" + bottle + "t"
  
  // To keep spacing tight and beautiful, we use flex or inline-flex with precise layout.
  return (
    <span className={`inline-flex items-baseline leading-none select-none ${sizeClassName} ${className}`}>
      <span>dr</span>
      <span className="mx-[0.03em] inline-block">
        <BottleIcon className={`${iconClassName} w-[0.45em] h-[0.9em]`} />
      </span>
      <span>nk</span>
      <span className="mx-[0.03em] inline-block">
        <BottleIcon className={`${iconClassName} w-[0.45em] h-[0.9em]`} />
      </span>
      <span>t</span>
    </span>
  );
}
