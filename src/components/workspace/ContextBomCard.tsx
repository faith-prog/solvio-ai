import type { CaseDetail } from '../../types/domain';
import { formatShortDate } from '../../utils/format';

export function ContextBomCard({ caseDetail }: { caseDetail: CaseDetail }) {
  const orderItem =
    caseDetail.order.items.find((it) => it.id === caseDetail.orderItemId) ??
    caseDetail.order.items[0];

  return (
    <section
      id="konteks"
      aria-labelledby="heading-context-bom"
      className="work-ledger-section"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 id="heading-context-bom" className="text-sm font-bold text-ink">
          Konteks Order &amp; Struktur BOM
        </h2>
        <span className="text-xs font-semibold tabular-nums text-ink-muted">
          {caseDetail.order.orderNumber} • {formatShortDate(caseDetail.order.orderDate)}
        </span>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 text-xs">
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="font-semibold text-ink-muted">Pelanggan B2B &amp; Area Layanan</div>
          <div className="mt-1 text-sm font-bold text-ink">
            {caseDetail.order.customerCompany}
          </div>
          <div className="mt-0.5 text-ink-muted">
            PIC: {caseDetail.order.contactName} ({caseDetail.order.contactEmail})
          </div>
          <div className="mt-1 text-ink">{caseDetail.order.shippingAddress}</div>
          <div className="mt-1.5 inline-block rounded border border-border bg-surface px-2 py-0.5 font-semibold tabular-nums text-ink">
            Area: {caseDetail.order.serviceArea}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="font-semibold text-ink-muted">Item &amp; Komponen Terdampak</div>
          <div className="mt-1 text-sm font-bold text-ink">
            {caseDetail.affectedProduct.productName}
          </div>
          <div className="text-ink-muted tabular-nums">
            SKU: {caseDetail.affectedProduct.sku} ({caseDetail.affectedProduct.variant})
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded border border-border bg-surface px-2 py-0.5 font-semibold tabular-nums text-ink">
              Qty Terdampak: {caseDetail.affectedQuantity}
            </span>
            <span className="rounded border border-border bg-surface px-2 py-0.5 font-semibold text-ink">
              {caseDetail.component
                ? `${caseDetail.component.code} (${caseDetail.component.name})`
                : 'Komponen belum ditentukan (identifikasi BOM oleh KITO)'}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-border bg-surface/80 p-3.5">
        <div className="text-xs font-semibold text-ink-muted">Deskripsi Keluhan</div>
        <p className="mt-1 text-sm leading-relaxed text-ink">{caseDetail.description}</p>
      </div>

      {orderItem && (
        <div className="mt-4">
          <h3 className="text-xs font-bold text-ink-muted">
            Daftar Komponen BOM Valid ({orderItem.sku})
          </h3>
          <div className="mt-2 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-muted text-ink-muted">
                  <th className="px-3 py-2 font-semibold">Kode</th>
                  <th className="px-3 py-2 font-semibold">Komponen</th>
                  <th className="px-3 py-2 font-semibold">Jalur</th>
                  <th className="px-3 py-2 font-semibold text-right">Qty/Unit</th>
                  <th className="px-3 py-2 font-semibold text-right">Stok Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orderItem.bomComponents.map((bom) => {
                  const isAffected = caseDetail.component?.id === bom.id;
                  return (
                    <tr
                      key={bom.id}
                      className={isAffected ? 'bg-approve/10 font-semibold' : 'bg-surface'}
                    >
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap text-ink">
                        {bom.code}
                      </td>
                      <td className="px-3 py-2 text-ink">
                        {bom.name}
                        {isAffected && (
                          <span className="ml-2 rounded border border-approve bg-surface px-1.5 py-0.5 text-[10px] font-bold text-approve">
                            TERDAMPAK
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-ink-muted whitespace-nowrap">
                        {bom.replaceability}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-ink">
                        {bom.quantityPerUnit}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-ink">
                        {bom.warehouseStockTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
