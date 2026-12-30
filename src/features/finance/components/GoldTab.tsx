import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import { removeById, upsertById } from '@/domain/finance/collections';
import type { StoredGoldPrices } from '@/domain/finance/goldRefresh';
import { goldAssetValue, goldSummary, type GoldPrices } from '@/domain/finance/insights';
import type { GoldAsset } from '@/domain/finance/types';
import { MaskedValue } from '@/ui/MaskedValue';
import { AnimatedValue } from '@/features/finance/components/visuals';
import { Field, ModalForm, SumInput, TextInput } from '@/features/finance/components/forms';
import { Segmented } from '@/ui/Segmented';
import { EmptyState, InlineActions, ListCard, ListRow } from '@/features/finance/components/lists';
import { ActionButton } from '@/features/finance/components/ActionButton';
import { clock12 } from '@/domain/clock';
import { captionLabel } from '@/features/finance/components/labels';
import { byLang, tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';

type Carat = 24 | 21;

/** When the prices were fetched, as "2026-10-28 6:10 AM". */
const updatedAt = (epochMs: number) => {
  const d = new Date(epochMs), two = (n: number) => String(n).padStart(2, '0');
  return byLang(
    `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${clock12(d)}`,
    `${d.toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}، ${clock12(d)}`,
  );
};
/** A carat as it is said: "24K", «عيار 24». */
const caratLabel = (carat: number) => byLang(`${carat}K`, `عيار ${carat}`);

/** Add and edit share one form: pass `initial` to edit. */
const GoldModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  initial: GoldAsset | null;
  prices: GoldPrices | null;
  onSave: (asset: GoldAsset) => void;
}> = ({ isOpen, onClose, initial, prices, onSave }) => {
  const [quantity, setQuantity] = useState('');
  const [carat, setCarat] = useState<Carat>(24);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setQuantity(initial ? String(initial.quantity) : '');
    setCarat(initial?.carat ?? 24);
    setPurchasePrice(initial?.purchasePrice ? String(initial.purchasePrice) : '');
    setNotes(initial?.notes ?? '');
  }, [isOpen, initial]);

  const spot = prices ? (carat === 24 ? prices.price24 : prices.price21) : undefined;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = evalAmount(quantity);
    if (!qty || qty <= 0) return;
    // A new asset with no price typed is booked at today's spot.
    const price = purchasePrice ? evalAmount(purchasePrice) : initial ? undefined : spot;
    onSave({
      id: initial?.id ?? `${Date.now()}`,
      quantity: qty,
      carat,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(price !== undefined ? { purchasePrice: price } : {}),
    });
    onClose();
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={initial ? tr('Edit Gold') : tr('Add Gold Asset')} raw maxWidth="max-w-sm">
      <ModalForm onSubmit={submit} submitLabel={initial ? tr('Save Changes') : tr('Add Asset')}>
        <Field label={tr('Weight in grams')}>
          <SumInput look="amount" placeholder={tr('e.g. {n}', { n: '10.500' })} value={quantity} onChange={(e) => setQuantity(e.target.value)} required autoFocus />
        </Field>
        <Field label={tr('Carat')}>
          <Segmented options={[{ value: 24, label: caratLabel(24) }, { value: 21, label: caratLabel(21) }]} value={carat} onChange={setCarat} />
        </Field>
        <Field
          label={tr('Purchase price / gram — EGP')}
          optional
          hint={!initial && spot && !purchasePrice ? tr('Auto-saves spot price ({price} / g)', { price: formatEGP(Math.round(spot)) }) : undefined}
        >
          <SumInput placeholder={spot ? tr('Current: {n}', { n: spot }) : tr('e.g. {n}', { n: 3800 })} value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} />
        </Field>
        <Field label={tr('Notes / label')} optional>
          <TextInput type="text" placeholder={tr('Optional')} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </ModalForm>
    </AppModal>
  );
};

export const GoldTab: React.FC<{
  gold: GoldAsset[];
  setGold: (next: GoldAsset[]) => Promise<void>;
  /** The spot prices and when they were fetched; null before the first fetch. */
  prices: StoredGoldPrices | null;
  privacyMode: boolean;
}> = ({ gold, setGold, prices, privacyMode }) => {
  const [modal, setModal] = useState<{ open: boolean; asset: GoldAsset | null }>({ open: false, asset: null });
  const summary = goldSummary(gold, prices);

  const save = (asset: GoldAsset) => setGold(upsertById(gold, asset));

  return (
    <div className="space-y-6">
      {/* Portfolio first; the spot price it's valued at beside it */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-6 md:col-span-2 flex flex-col justify-between gap-4">
          <p className={captionLabel}>{tr('Portfolio value')}</p>
          {prices ? (
            <div>
              <MaskedValue disabled={!privacyMode} className="font-mono-main text-4xl font-black text-ink">{formatEGP(Math.round(summary.value))}</MaskedValue>
              <p className="font-mono-main text-[10px] text-ink-mute mt-2">{byLang(summary.weight.toFixed(2), `${Number(summary.weight.toFixed(2))} `)}{tr('g total weight')}</p>
              {summary.pnl !== null && (
                <p className="font-mono-main text-[12px] font-bold mt-1" style={{ color: summary.pnl >= 0 ? 'var(--forest)' : 'var(--rust)' }}>
                  {summary.pnl >= 0 ? '▲ ' : '▼ '}
                  <MaskedValue disabled={!privacyMode}>{formatEGP(Math.round(Math.abs(summary.pnl)))}</MaskedValue>
                  {' '}{summary.pnl >= 0 ? tr('profit') : tr('loss')}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p className="font-mono-main text-4xl font-black text-ink-mute">—</p>
              <p className="font-mono-main text-[10px] text-ink-mute mt-1">{tr('Prices offline')}</p>
            </div>
          )}
        </div>

        <div className="card p-6">
          <p className={`${captionLabel} mb-4`}>{tr('Spot / gram')}</p>
          {prices ? (
            <div className="space-y-3">
              {([[caratLabel(24), prices.price24], [caratLabel(21), prices.price21]] as const).map(([carat, value]) => (
                <div key={carat} className="flex justify-between items-baseline">
                  <span className="font-mono-main text-xs font-bold text-ink-mute">{carat}</span>
                  <AnimatedValue value={value} className="font-mono-main text-xl font-black" />
                </div>
              ))}
              <p className="font-mono-main text-[10px] text-ink-mute pt-1">{tr('Updated')} {updatedAt(prices.fetchedAt)}</p>
            </div>
          ) : (
            <p className="font-mono-main text-xs text-ink-mute">{tr('— not fetched yet')}</p>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center">
        <p className={captionLabel}>{tr('Assets')}</p>
        <ActionButton onClick={() => setModal({ open: true, asset: null })}>{tr('Add')}</ActionButton>
      </div>

      {gold.length === 0 ? (
        <EmptyState>{tr('No gold assets added yet.')}</EmptyState>
      ) : (
        <ListCard>
          {gold.map((g, i) => {
            const current = goldAssetValue(g, prices);
            const paid = g.purchasePrice ? g.purchasePrice * g.quantity : null;
            const pnl = paid !== null && prices ? current - paid : null;
            return (
              <ListRow key={g.id} first={i === 0}>
                <div className="flex-1 min-w-0">
                  <p className="font-mono-main font-black text-xl">
                    {byLang(`${g.quantity}g`, `${g.quantity} جم`)} <span className="font-bold text-xs ms-1 text-ink-mute">{caratLabel(g.carat)}</span>
                  </p>
                  {g.notes && <p className="font-mono-main italic text-[12px] mt-1 text-ink-mute">{g.notes}</p>}
                </div>
                <div className="text-end">
                  <p className="font-mono-main font-black text-xl">{formatEGP(Math.round(current))}</p>
                  {paid !== null && (
                    <p className="font-mono-main text-[12px] mt-1 text-ink-mute">
                      {tr('Paid')} {formatEGP(paid)}
                      {pnl !== null && (
                        <span className="font-bold ms-2" style={{ color: pnl >= 0 ? 'var(--forest)' : 'var(--rust)' }}>{pnl >= 0 ? '+' : ''}{formatEGP(Math.round(pnl))}</span>
                      )}
                    </p>
                  )}
                </div>
                <InlineActions onEdit={() => setModal({ open: true, asset: g })} onRemove={() => setGold(removeById(gold, g.id))} />
              </ListRow>
            );
          })}
        </ListCard>
      )}

      <GoldModal
        isOpen={modal.open}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        initial={modal.asset}
        prices={prices}
        onSave={save}
      />
    </div>
  );
};
