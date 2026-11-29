"use client";

import React from "react";

export default function LandingContainer({
  children,
  className = "",
}) {
  return (
    <div
      className={`mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 ${className}`}
    >
      {children}
    </div>
  );
}