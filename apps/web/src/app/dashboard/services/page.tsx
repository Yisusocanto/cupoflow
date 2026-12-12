'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { ApiError } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import type { StaffService } from '@/lib/staff-api';

export default function DashboardServicesPage() {
  const { request } = useAuth();
  const [services, setServices] = useState<StaffService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [bufferMinutes, setBufferMinutes] = useState(15);
  const [priceDollars, setPriceDollars] = useState('65');
  const [saving, setSaving] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await request<StaffService[]>('/services');
      setServices(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar los servicios.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setDurationMinutes(45);
    setBufferMinutes(15);
    setPriceDollars('65');
  };

  const startEdit = (service: StaffService) => {
    setEditingId(service.id);
    setName(service.name);
    setDescription(service.description ?? '');
    setDurationMinutes(service.durationMinutes);
    setBufferMinutes(service.bufferMinutes);
    setPriceDollars(String(service.priceCents / 100));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const priceCents = Math.max(0, Math.round(Number(priceDollars) * 100));

    try {
      if (editingId) {
        await request(`/services/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name,
            description: description.trim() ? description.trim() : null,
            durationMinutes,
            bufferMinutes,
            priceCents,
          }),
        });
      } else {
        await request('/services', {
          method: 'POST',
          body: JSON.stringify({
            name,
            description: description.trim() ? description.trim() : undefined,
            durationMinutes,
            bufferMinutes,
            priceCents,
          }),
        });
      }
      resetForm();
      await loadServices();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar el servicio.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (service: StaffService) => {
    try {
      await request(`/services/${service.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      await loadServices();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos actualizar el servicio.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Catálogo de servicios</h1>
        <p className="text-sm text-slate-500">
          Configura duración de atención al paciente, buffer de esterilización y precio base
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Cargando servicios...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Servicio</th>
                  <th className="px-4 py-3 font-medium">Duración</th>
                  <th className="px-4 py-3 font-medium">Buffer</th>
                  <th className="px-4 py-3 font-medium">Precio</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {services.map((service) => (
                  <tr key={service.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{service.name}</p>
                      {service.description ? (
                        <p className="text-xs text-slate-500">{service.description}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-700">
                      {service.durationMinutes} min
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-700">
                      +{service.bufferMinutes} min
                    </td>
                    <td className="px-4 py-3.5 font-medium tabular-nums text-slate-900">
                      {formatCurrency(service.priceCents, service.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleActive(service)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          service.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {service.isActive ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(service)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3 w-3" />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Editar servicio' : 'Nuevo servicio'}
          </h2>

          <div>
            <label htmlFor="service-name" className="block text-xs font-medium text-slate-700">
              Nombre
            </label>
            <input
              id="service-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="service-desc" className="block text-xs font-medium text-slate-700">
              Descripción
            </label>
            <textarea
              id="service-desc"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="service-duration"
                className="block text-xs font-medium text-slate-700"
              >
                Minutos
              </label>
              <input
                id="service-duration"
                type="number"
                required
                min={5}
                max={480}
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(Number(event.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="service-buffer" className="block text-xs font-medium text-slate-700">
                Buffer
              </label>
              <input
                id="service-buffer"
                type="number"
                required
                min={0}
                max={120}
                value={bufferMinutes}
                onChange={(event) => setBufferMinutes(Number(event.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="service-price" className="block text-xs font-medium text-slate-700">
                Precio USD
              </label>
              <input
                id="service-price"
                type="number"
                required
                min={0}
                step="0.01"
                value={priceDollars}
                onChange={(event) => setPriceDollars(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear servicio'}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
