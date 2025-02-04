import '@/styles/globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
      <div className="flex">
        <div>flex</div>
        <div className='w-full'>
        {children}</div>
        </div>
  );
}
