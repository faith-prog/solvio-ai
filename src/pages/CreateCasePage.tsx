import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Search } from 'lucide-react';
import { getApiMode, solvioApi } from '../api/client';
import type { OrderDetailsView, OrderSearchRow } from '../api/viewModels';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { CaseType } from '../types/domain';
import { formatShortDate } from '../utils/format';

export function CreateCasePage() {
  const { session, handleAuthError } = useAuth();
  const navigate = useNavigate();

  const [orderQuery, setOrderQuery] = useState('');
  const isLive = getApiMode() === 'live';
  const [orders, setOrders] = useState<OrderSearchRow[]>([]);
  const [searchingOrders, setSearchingOrders] = useState(!isLive);
  const [submittedOrderQuery, setSubmittedOrderQuery] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<OrderDetailsView | null>(null);
  const [loadingOrderDetail, setLoadingOrderDetail] = useState(false);

  const [orderItemId, setOrderItemId] = useState('');
  const [caseType, setCaseType] = useState<CaseType>('MISSING_COMPONENT');
  const [componentId, setComponentId] = useState<string>('');
  const [affectedQuantity, setAffectedQuantity] = useState<number>(1);
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const searchSequence = useRef(0);
  const orderSequence = useRef(0);

  const runOrderSearch = useCallback(async (q: string) => {
    const sequence = ++searchSequence.current;
    setSubmittedOrderQuery(q.trim());
    setSearchingOrders(true);
    setError(null);
    try {
      const results = await solvioApi.searchOrders(session, q);
      if (sequence === searchSequence.current) setOrders(results);
    } catch (err) {
      if (sequence === searchSequence.current && !handleAuthError(err)) {
        setOrders([]);
        setError(err);
      }
    } finally {
      if (sequence === searchSequence.current) setSearchingOrders(false);
    }
  }, [session, handleAuthError]);

  useEffect(() => {
    if (!isLive) void runOrderSearch('');
    return () => {
      searchSequence.current += 1;
      orderSequence.current += 1;
    };
  }, [isLive, runOrderSearch]);

  const handleSelectOrder = async (orderId: string) => {
    const sequence = ++orderSequence.current;
    setLoadingOrderDetail(true);
    setSelectedOrder(null);
    setOrderItemId('');
    setComponentId('');
    setError(null);
    try {
      const detail = await solvioApi.getOrderDetail(session, orderId);
      if (sequence !== orderSequence.current) return;
      setSelectedOrder(detail);
      const firstItemId = detail.items[0]?.id ?? '';
      setOrderItemId(firstItemId);
    } catch (err) {
      if (sequence === orderSequence.current && !handleAuthError(err)) setError(err);
    } finally {
      if (sequence === orderSequence.current) setLoadingOrderDetail(false);
    }
  };

  const selectedItem =
    selectedOrder?.items.find((it) => it.id === orderItemId) ?? selectedOrder?.items[0] ?? null;

  const trimmedLen = description.trim().length;
  const isDescriptionValid = trimmedLen >= 5 && trimmedLen <= 2000;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loadingOrderDetail || submitting || !selectedOrder || !selectedItem || !isDescriptionValid) return;
    setError(null);
    setSubmitting(true);
    try {
      const created = await solvioApi.createCase(session, {
        orderId: selectedOrder.id,
        orderItemId: selectedItem.id,
        caseType,
        componentId: componentId || null,
        affectedQuantity,
        description,
      });
      navigate(`/cases/${created.id}`);
    } catch (err) {
      if (!handleAuthError(err)) setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <header className="work-heading work-entry">
          <div>
            <Link
              to="/cases"
              className="work-touch inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke antrean
            </Link>
            <h1 className="work-title mt-2">
              Buat kasus
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Pilih pesanan pelanggan, lalu catat komponen yang hilang atau rusak.
            </p>
          </div>
        </header>

        {error != null && <ErrorBanner error={error} onDismiss={() => setError(null)} />}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
          {/* Column 1: Order Search & BOM Detail */}
          <section className="min-w-0 space-y-4 xl:col-span-7">
            <div className="work-intake-panel rounded-sm">
              <h2 className="flex items-center gap-2 font-bold"><span className="work-index" aria-hidden="true">01</span>Pilih pesanan</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runOrderSearch(orderQuery);
                }}
                className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1"
              >
                <label htmlFor="order-search-input" className="col-span-full text-xs font-semibold text-ink-muted">
                  Nomor pesanan, perusahaan, atau produk
                </label>
                <input
                  id="order-search-input"
                  type="search"
                  maxLength={100}
                  required={isLive}
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Cari ORD-2026, nama perusahaan, atau produk..."
                  className="block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border border-[#C9C5BC] bg-[#F7F6F3] px-4 text-sm font-semibold text-[#181C20] hover:bg-[#F1EFEA]"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Cari
                </button>
              </form>

              <div className="mt-3 divide-y divide-[#E2E0DA] rounded border border-[#E2E0DA]">
                {searchingOrders ? (
                  <div className="p-4 text-xs text-[#4B5563]" role="status">
                    Mencari data order...
                  </div>
                ) : orders.length === 0 ? (
                  <div className="p-4 text-xs text-[#4B5563]">
                    {isLive && !submittedOrderQuery
                      ? 'Masukkan nomor pesanan atau nama pelanggan untuk mencari di Core.'
                      : 'Tidak ada pesanan ditemukan untuk kata kunci tersebut.'}
                  </div>
                ) : (
                  orders.map((ord) => {
                    const active = selectedOrder?.id === ord.id;
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSelectOrder(ord.id)}
                        className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors ${
                          active ? 'bg-[#1D6F63]/10' : 'bg-white hover:bg-[#F7F6F3]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold tabular-nums text-[#181C20]">
                              {ord.orderNumber}
                            </span>
                            <span className="text-xs font-medium text-[#4B5563]">
                              {ord.customerCompany}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-xs text-[#4B5563]">
                            {[ord.primaryProductName, `${ord.itemCount} item`, ord.city].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs tabular-nums text-[#4B5563]">
                            {formatShortDate(ord.orderDate)}
                          </span>
                          {active && <Check className="h-4 w-4 text-[#1D6F63]" aria-hidden="true" />}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Selected Order BOM Detail */}
            <div className="work-intake-panel rounded-sm">
              <h2 className="text-sm font-bold text-[#181C20]">
                Detail Order &amp; Daftar Komponen BOM Valid
              </h2>
              {loadingOrderDetail ? (
                <p className="mt-3 text-xs text-[#4B5563]" role="status">
                  Memuat detail order dan struktur BOM...
                </p>
              ) : !selectedOrder ? (
                <p className="mt-2 text-xs text-[#4B5563]">
                  Pilih salah satu order di atas untuk menampilkan item produk dan daftar komponen BOM.
                </p>
              ) : (
                <div className="mt-3 space-y-4">
                  <dl className="grid grid-cols-1 gap-2 rounded border border-[#E2E0DA] bg-[#F7F6F3] p-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[#4B5563]">Pelanggan B2B</dt>
                      <dd className="font-semibold text-[#181C20]">
                        {selectedOrder.customerCompany}
                        {selectedOrder.contactName && ` (${selectedOrder.contactName})`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B5563]">Area Layanan</dt>
                      <dd className="font-semibold tabular-nums text-[#181C20]">
                        {selectedOrder.serviceArea}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[#4B5563]">Alamat Pengiriman</dt>
                      <dd className="text-[#181C20]">{selectedOrder.shippingAddress ?? 'Tidak tersedia dari Core'}</dd>
                    </div>
                  </dl>

                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="rounded border border-[#E2E0DA]">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E0DA] bg-[#F7F6F3] px-3 py-2">
                        <div>
                          <span className="text-xs font-bold text-[#181C20]">
                            {item.productName ?? 'Nama produk tidak tersedia'}
                          </span>
                          <span className="ml-2 text-xs tabular-nums text-[#4B5563]">
                            {item.sku}
                          </span>
                        </div>
                        <span className="text-xs font-semibold tabular-nums text-[#181C20]">
                          Qty Order: {item.quantityOrdered}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#E2E0DA] text-[#4B5563]">
                              <th className="px-3 py-2 font-semibold">Kode BOM</th>
                              <th className="px-3 py-2 font-semibold">Nama Komponen</th>
                              <th className="px-3 py-2 font-semibold">Jalur Resolusi</th>
                              <th className="px-3 py-2 font-semibold text-right">Stok</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E0DA]">
                            {item.bomComponents.map((bom) => (
                              <tr key={bom.id}>
                                <td className="px-3 py-2 font-medium tabular-nums text-[#181C20] whitespace-nowrap">
                                  {bom.code}
                                </td>
                                <td className="px-3 py-2 text-[#181C20]">{bom.name}</td>
                                <td className="px-3 py-2 text-[#4B5563] whitespace-nowrap">
                                  {bom.replaceability}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#181C20]">
                                  {bom.warehouseStockTotal ?? 'Tidak tersedia'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Column 2: Case Form */}
          <section className="work-intake-panel min-w-0 rounded-sm xl:col-span-5">
            <h2 className="flex items-center gap-2 font-bold"><span className="work-index" aria-hidden="true">02</span>Catat keluhan</h2>
            {loadingOrderDetail ? (
              <p className="mt-2 text-xs text-ink-muted" role="status">Menunggu detail pesanan yang dipilih.</p>
            ) : !selectedOrder ? (
              <p className="mt-2 text-xs text-[#4B5563]">
                Formulir akan aktif setelah Anda memilih order di panel sebelah kiri.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="case-order-item"
                    className="block text-xs font-semibold text-[#181C20]"
                  >
                    Item Produk pada Order <span className="text-red-700">*</span>
                  </label>
                  <select
                    id="case-order-item"
                    value={orderItemId}
                    onChange={(e) => {
                      setOrderItemId(e.target.value);
                      setComponentId('');
                    }}
                    className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
                  >
                    {selectedOrder.items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.productName} ({it.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="case-type"
                    className="block text-xs font-semibold text-[#181C20]"
                  >
                    Tipe Keluhan (caseType) <span className="text-red-700">*</span>
                  </label>
                  <select
                    id="case-type"
                    value={caseType}
                    onChange={(e) => setCaseType(e.target.value as CaseType)}
                    className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
                  >
                    <option value="MISSING_COMPONENT">MISSING_COMPONENT (Komponen Hilang)</option>
                    <option value="DAMAGED_COMPONENT">DAMAGED_COMPONENT (Komponen Rusak)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="case-component"
                    className="block text-xs font-semibold text-[#181C20]"
                  >
                    Komponen BOM Terdampak (Opsional)
                  </label>
                  <select
                    id="case-component"
                    value={componentId}
                    onChange={(e) => setComponentId(e.target.value)}
                    className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
                  >
                    <option value="">
                      Biarkan kosong (KITO identifikasi otomatis dari BOM)
                    </option>
                    {selectedItem?.bomComponents.map((bom) => (
                      <option key={bom.id} value={bom.id}>
                        {bom.code}: {bom.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-[#4B5563]">
                    Kosongkan jika pelanggan belum menyebutkan nama komponen secara pasti.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="case-qty"
                    className="block text-xs font-semibold text-[#181C20]"
                  >
                    Kuantitas Terdampak (min. 1) <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="case-qty"
                    type="number"
                    min={1}
                    required
                    value={affectedQuantity}
                    onChange={(e) => setAffectedQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm tabular-nums text-[#181C20]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="case-description"
                      className="block text-xs font-semibold text-[#181C20]"
                    >
                      Deskripsi Keluhan (5 hingga 2000 karakter){' '}
                      <span className="text-red-700">*</span>
                    </label>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isDescriptionValid ? 'text-[#4B5563]' : 'text-red-700 font-semibold'
                      }`}
                    >
                      {trimmedLen} / 2000
                    </span>
                  </div>
                  <textarea
                    id="case-description"
                    rows={5}
                    required
                    minLength={5}
                    maxLength={2000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan kondisi komponen, nomor batch/unit jika ada, dan gejala yang dilaporkan klien..."
                    className="mt-1 block w-full rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting || !selectedItem || !isDescriptionValid}
                    className="work-primary w-full text-sm disabled:opacity-55"
                  >
                    {submitting ? 'Menyimpan Case...' : 'Buat Case & Buka Workspace'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
