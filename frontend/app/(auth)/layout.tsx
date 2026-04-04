import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    template: "%s | SaaS Brás",
    default: "SaaS Brás",
  },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="py-6 px-4 flex justify-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">S</span>
          </div>
          <span className="text-gray-900 font-semibold text-lg">SaaS Brás</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
            {children}
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-sm text-gray-400">
        &copy; {new Date().getFullYear()} SaaS Brás. Todos os direitos reservados.
      </footer>
    </div>
  );
}
