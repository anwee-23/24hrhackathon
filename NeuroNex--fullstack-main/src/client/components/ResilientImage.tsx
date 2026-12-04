import React, { useState } from "react";
import { AnimalType } from "../types";

interface ResilientImageProps {
  src: string;
  alt: string;
  animalType?: AnimalType;
  className?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  animalType = "DOG",
  className = "w-full h-full object-cover",
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAE8E1] text-[#575653] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="w-8 h-8 mb-2 stroke-[#1B4332]"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 10h.01M15 10h.01M9.5 15a3.5 3.5 0 0 0 5 0"
          />
        </svg>
        <span className="text-xs font-medium text-[#141413]">
          Field Visual · {animalType}
        </span>
        <span className="text-[11px] text-[#575653] mt-0.5 line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
