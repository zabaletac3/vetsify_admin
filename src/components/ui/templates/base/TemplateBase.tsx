'use client';

import React from 'react';

interface TemplateBaseProps {
  children?: React.ReactNode;
}

export default function TemplateBase({ children }: TemplateBaseProps) {
  return (
    <div className='min-h-screen bg-background'>
      <main className='container mx-auto p-6'>
        {children}
      </main>
    </div>
  );
}