"use client";

import { useRouter } from "next/navigation";

export default function Dashboard() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col">
      <div className="bg-black text-white p-4 flex justify-between">
        <h1 className="text-xl font-bold">Panel Administrativo</h1>
        <button
          onClick={handleLogout}
          className="bg-red-600 px-4 py-2 rounded hover:bg-red-700"
        >
          Cerrar sesión
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="bg-black p-8 rounded-2xl shadow-lg">
          <h2 className="text-2xl font-semibold mb-4">
            Bienvenido al Sistema Hospitalario 🏥
          </h2>
          <p>Has iniciado sesión correctamente.</p>
        </div>
      </div>
    </div>
  );
}