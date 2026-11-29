import type { SVGProps } from 'react';

export function BrandLogo({ className = 'h-9 w-9', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect width="40" height="40" rx="6" fill="#14532D" />
      <path d="M6 30C12 26 22 28 34 24" stroke="#166534" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 24C14 20 24 22 34 18" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 18C12 14 20 16 34 12" stroke="#86EFAC" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M22 6C22 6 29 15 29 20C29 23.866 25.866 27 22 27C18.134 27 15 23.866 15 20C15 15 22 6 22 6Z"
        fill="#0369A1"
      />
      <path d="M20 16C20 16 23 20 23 22" stroke="#BAE6FD" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
