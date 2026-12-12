'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
import type { StaffCustomer } from '@/lib/staff-api';

export default function DashboardCustomersPage() {
  const { request } = useAuth();
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(
    async (queryText: string) => {
      setLoading(true);
      setError(null);
      try {
        const suffix = queryText.trim()
          ? `?search=${encodeURIComponent(queryText.trim())}`
          : '';
        const data = await request<StaffCustomer[]>(`/customers${suffix}`);
        setCustomers(data);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'No pudimos cargar los clientes.');
      } finally {
        setLoading(false);
      }
    },
    [request],
  );

  useEffect(() => {
    void loadCustomers('');
  }, [loadCustomers]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadCustomers(search);
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await request('/customers', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          phone,
          email: email.trim() ? email.trim() : undefined,
        }),
      });
      setFullName('');
      setPhone('');
      setEmail('');
      await loadCustomers(search);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos registrar el cliente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Pacientes y confiabilidad</h1>
          <p className="text-sm text-slate-500">
            Historial de asistencia, cancelaciones tardías y score anti-ausencias
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre o teléfono..."
              className="w-64 rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Buscar
          </button>
        </form>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Cargando clientes...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Paciente</th>
                  <th className="px-4 py-3 font-medium">Teléfono</th>
                  <th className="px-4 py-3 font-medium">Reliability Score</th>
                  <th className="px-4 py-3 font-medium">Completadas</th>
                  <th className="px-4 py-3 font-medium">Canc. tardías</th>
                  <th className="px-4 py-3 font-medium">No-shows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers.map((customer) => {
                  const isLowScore = customer.reliabilityScore < 60;
                  return (
                    <tr key={customer.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{customer.fullName}</p>
                        {customer.email ? (
                          <p className="text-xs text-slate-500">{customer.email}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">{customer.phone}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                            isLowScore
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {customer.reliabilityScore}/100
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">
                        {customer.completedCount}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">
                        {customer.lateCancelCount}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">
                        {customer.noShowCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <form
          onSubmit={handleCreate}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-base font-semibold text-slate-900">Registrar paciente</h2>
          <div>
            <label htmlFor="cust-name" className="block text-xs font-medium text-slate-700">
              Nombre completo
            </label>
            <input
              id="cust-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cust-phone" className="block text-xs font-medium text-slate-700">
              Teléfono
            </label>
            <input
              id="cust-phone"
              type="tel"
              required
              minLength={5}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cust-email" className="block text-xs font-medium text-slate-700">
              Correo (opcional)
            </label>
            <input
              id="cust-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? 'Guardando...' : 'Agregar paciente'}
          </button>
        </form>
      </div>
    </div>
  );
}
