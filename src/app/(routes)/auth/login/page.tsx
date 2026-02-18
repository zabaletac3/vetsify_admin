'use client';

import { Button } from '@/components/ui/atoms/button';
import { ModeToggle } from '@/components/ui/molecules/mode-toggle';

export default function LoginPage() {
  return (
    <div className='flex min-h-screen items-center justify-center bg-background'>
      <div className='w-full max-w-md space-y-8 p-8'>
        <div className='text-center'>
          <h1 className='text-3xl font-bold tracking-tight text-foreground'>
            Vetsify Admin
          </h1>
          <p className='mt-2 text-muted-foreground'>
            Template de Dashboard con Next.js
          </p>
        </div>
        
        <div className='space-y-4'>
          <div className='flex justify-center'>
            <ModeToggle />
          </div>
          
          <div className='flex gap-4 justify-center'>
            <Button variant='default'>Default</Button>
            <Button variant='secondary'>Secondary</Button>
          </div>
          
          <div className='flex gap-4 justify-center'>
            <Button variant='outline'>Outline</Button>
            <Button variant='ghost'>Ghost</Button>
          </div>
          
          <div className='flex gap-4 justify-center'>
            <Button variant='destructive'>Destructive</Button>
            <Button variant='link'>Link</Button>
          </div>
        </div>
        
        <div className='text-center text-sm text-muted-foreground'>
          <p>Este es un template basado en la arquitectura de Lideris</p>
          <p className='mt-2'>Incluye: Next.js 16, Tailwind CSS v4, shadcn/ui, Redux Toolkit, y más</p>
        </div>
      </div>
    </div>
  );
}