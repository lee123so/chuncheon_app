'use client'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex">
      {/* <div>flex</div> */}
      <div className="max-w-md w-full  h-screen relative bg-color_light dark:bg-gray-950">
        {children}
      </div>
    </div>
  );
}
