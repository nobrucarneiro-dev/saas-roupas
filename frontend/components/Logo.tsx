interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export function Logo({ variant = 'light', size = 'md', showText = true }: LogoProps) {
  const sizes = {
    sm: { icon: 24, text: 'text-lg' },
    md: { icon: 32, text: 'text-2xl' },
    lg: { icon: 40, text: 'text-3xl' },
  };

  const iconSize = sizes[size].icon;
  const textClass = sizes[size].text;

  return (
    <div className="flex items-center gap-3">
      {/* Ícone da barraquinha/tenda estilizada */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
      >
        {/* Topo da tenda (triângulos coloridos) */}
        <path
          d="M20 5L10 15H30L20 5Z"
          fill="#F97316"
          className="drop-shadow-md"
        />
        <path
          d="M10 15L5 20H15L10 15Z"
          fill="#FACC15"
        />
        <path
          d="M30 15L35 20H25L30 15Z"
          fill="#8B5CF6"
        />
        
        {/* Base da barraca */}
        <rect x="8" y="20" width="24" height="15" fill={variant === 'light' ? '#FFFFFF' : '#F97316'} fillOpacity="0.9" />
        
        {/* Listras da barraca */}
        <line x1="14" y1="20" x2="14" y2="35" stroke="#F97316" strokeWidth="1.5" />
        <line x1="20" y1="20" x2="20" y2="35" stroke="#FACC15" strokeWidth="1.5" />
        <line x1="26" y1="20" x2="26" y2="35" stroke="#8B5CF6" strokeWidth="1.5" />
        
        {/* Porta */}
        <rect x="16" y="27" width="8" height="8" rx="1" fill={variant === 'light' ? '#1E1B4B' : '#FFFFFF'} />
      </svg>

      {/* Texto */}
      {showText && (
        <span className={`${textClass} font-bold ${variant === 'light' ? 'text-white' : 'text-gray-900'}`}>
          Feirafy
        </span>
      )}
    </div>
  );
}
