import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2, Wallet } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Transaction } from '../types';
import { downloadFile, formatCurrency, formatDateES, todayISO, uid } from '../utils/helpers';
import { Badge, EmptyState, ProgressBar, SectionHeader } from '../components/ui';

export const FinanceView: React.FC = () => {
  const { state, setState, updateSettings, notify } = useApp();
  const [tab, setTab] = useState<'movimientos' | 'deudas' | 'ahorros'>('movimientos');
  const currency = state.settings.currency || 'ARS';

  // Movimiento form
  const [type, setType] = useState<'ingreso' | 'gasto'>('gasto');
  const [kind, setKind] = useState<'fijo' | 'variable'>('variable');
  const [category, setCategory] = useState('General');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());

  // Deuda form
  const [dName, setDName] = useState('');
  const [dTotal, setDTotal] = useState('');
  const [dCuotas, setDCuotas] = useState('3');
  const [dDue, setDDue] = useState('10');

  // Ahorro form
  const [sName, setSName] = useState('');
  const [sTarget, setSTarget] = useState('');
  const [sSaved, setSSaved] = useState('0');

  const monthPrefix = todayISO().slice(0, 7);

  const summary = useMemo(() => {
    const thisMonth = state.transactions.filter((t) => t.date.startsWith(monthPrefix));
    const income = thisMonth
      .filter((t) => t.type === 'ingreso')
      .reduce((acc, t) => acc + t.amount, 0);
    const expense = thisMonth
      .filter((t) => t.type === 'gasto')
      .reduce((acc, t) => acc + t.amount, 0);
    const fixed = thisMonth
      .filter((t) => t.type === 'gasto' && t.kind === 'fijo')
      .reduce((acc, t) => acc + t.amount, 0);
    const variable = expense - fixed;
    return { income, expense, balance: income - expense, fixed, variable };
  }, [state.transactions, monthPrefix]);

  const budgetPct =
    state.settings.monthlyBudget > 0
      ? Math.round((summary.expense / state.settings.monthlyBudget) * 100)
      : 0;

  const exportCSV = () => {
    const header = 'fecha,tipo,clase,categoria,descripcion,monto,pagado';
    const rows = state.transactions.map((t) =>
      [t.date, t.type, t.kind, `"${t.category}"`, `"${t.description}"`, t.amount, t.paid].join(',')
    );
    downloadFile(`finanzas-${todayISO()}.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
    notify('Movimientos exportados a CSV.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow={`Finanzas personales · ${currency}`}
        title="Control financiero"
        subtitle="Seguí ingresos, gastos fijos y variables, presupuesto mensual, cuotas y metas de ahorro."
        action={
          <button onClick={exportCSV} className="btn-ghost flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Exportar CSV
          </button>
        }
      />

      {/* Resumen mensual */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Ingresos del mes</div>
          <div className="font-mono text-2xl font-semibold text-sage mt-1">
            {formatCurrency(summary.income, currency)}
          </div>
        </div>
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Gastos del mes</div>
          <div className="font-mono text-2xl font-semibold text-danger mt-1">
            {formatCurrency(summary.expense, currency)}
          </div>
        </div>
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Balance</div>
          <div
            className={`font-mono text-2xl font-semibold mt-1 ${
              summary.balance >= 0 ? 'text-ink' : 'text-danger'
            }`}
          >
            {formatCurrency(summary.balance, currency)}
          </div>
        </div>
        <div className="card-paper p-4 space-y-1.5">
          <div className="flex justify-between text-xs text-muted">
            <span>Presupuesto</span>
            <span className="font-mono">{budgetPct}%</span>
          </div>
          <input
            type="number"
            value={state.settings.monthlyBudget || ''}
            onChange={(e) => updateSettings({ monthlyBudget: Number(e.target.value) || 0 })}
            placeholder="Definir tope mensual"
            className="input-paper w-full py-1 text-xs"
          />
          <ProgressBar
            value={budgetPct}
            color={budgetPct > 100 ? 'var(--danger)' : 'var(--sage)'}
            height="h-1.5"
          />
        </div>
      </div>

      {/* Gráfico visual simple comparativo */}
      <div className="card-paper p-5">
        <h3 className="font-editorial text-xl font-semibold text-ink mb-3">
          Distribución del mes
        </h3>
        {(() => {
          const max = Math.max(summary.income, summary.expense, summary.fixed, summary.variable, 1);
          const bars = [
            { label: 'Ingresos', val: summary.income, color: 'var(--sage)' },
            { label: 'Gastos fijos', val: summary.fixed, color: 'var(--accent)' },
            { label: 'Gastos variables', val: summary.variable, color: 'var(--danger)' },
          ];
          return (
            <div className="space-y-3">
              {bars.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">{b.label}</span>
                    <span className="font-mono text-ink">{formatCurrency(b.val, currency)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${(b.val / max) * 100}%`, backgroundColor: b.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-borderc pb-3">
        {(
          [
            ['movimientos', 'Movimientos'],
            ['deudas', 'Deudas y cuotas'],
            ['ahorros', 'Metas de ahorro'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              tab === id
                ? 'bg-accent text-surface dark:text-[#120f0c] border-accent'
                : 'bg-surface border-borderc text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'movimientos' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!description.trim() || !amount) return;
              const tx: Transaction = {
                id: uid('tx'),
                type,
                kind,
                category: category.trim() || 'General',
                description: description.trim(),
                amount: Number(amount),
                date,
                paid: true,
              };
              setState((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));
              setDescription('');
              setAmount('');
              notify('Movimiento registrado.');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-6 gap-2"
          >
            <select value={type} onChange={(e) => setType(e.target.value as 'ingreso' | 'gasto')} className="input-paper">
              <option value="gasto">Gasto</option>
              <option value="ingreso">Ingreso</option>
            </select>
            <select value={kind} onChange={(e) => setKind(e.target.value as 'fijo' | 'variable')} className="input-paper">
              <option value="variable">Variable</option>
              <option value="fijo">Fijo</option>
            </select>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="input-paper sm:col-span-2" />
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Monto (${currency})`} className="input-paper" />
            <button type="submit" className="btn-sage flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Sumar
            </button>
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoría (ej: Transporte, Comida, Corralón)" className="input-paper sm:col-span-3" />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-paper sm:col-span-3" />
          </form>

          {state.transactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-7 h-7" />}
              title="Sin movimientos cargados"
              description="Registrá tu primer ingreso o gasto en pesos para empezar a ver tu balance mensual."
            />
          ) : (
            <div className="space-y-2">
              {state.transactions.map((t) => (
                <div key={t.id} className="card-paper p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink">{t.description}</span>
                      <Badge>{t.category}</Badge>
                      <Badge variant={t.kind === 'fijo' ? 'accent' : 'neutral'}>{t.kind}</Badge>
                    </div>
                    <div className="text-xs text-muted mt-0.5">{formatDateES(t.date)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-sm font-semibold ${
                        t.type === 'ingreso' ? 'text-sage' : 'text-danger'
                      }`}
                    >
                      {t.type === 'ingreso' ? '+' : '-'} {formatCurrency(t.amount, currency)}
                    </span>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          transactions: prev.transactions.filter((x) => x.id !== t.id),
                        }))
                      }
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'deudas' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dName.trim() || !dTotal) return;
              const n = Math.max(1, Number(dCuotas));
              const total = Number(dTotal);
              setState((prev) => ({
                ...prev,
                debts: [
                  ...prev.debts,
                  {
                    id: uid('debt'),
                    name: dName.trim(),
                    totalAmount: total,
                    installmentsTotal: n,
                    installmentsPaid: 0,
                    installmentAmount: total / n,
                    dueDay: Number(dDue) || 10,
                  },
                ],
              }));
              setDName('');
              setDTotal('');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
          >
            <input value={dName} onChange={(e) => setDName(e.target.value)} placeholder="Concepto / tarjeta" className="input-paper sm:col-span-2" />
            <input type="number" value={dTotal} onChange={(e) => setDTotal(e.target.value)} placeholder="Total ARS" className="input-paper" />
            <input type="number" min={1} value={dCuotas} onChange={(e) => setDCuotas(e.target.value)} placeholder="Cuotas" className="input-paper" />
            <button type="submit" className="btn-primary">Agregar</button>
          </form>
          {state.debts.length === 0 ? (
            <EmptyState title="Sin deudas ni cuotas" description="Llevá el control de compras en cuotas y vencimientos." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.debts.map((d) => {
                const pct = Math.round((d.installmentsPaid / d.installmentsTotal) * 100);
                return (
                  <div key={d.id} className="card-paper p-4 space-y-2.5">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium text-ink">{d.name}</h4>
                        <p className="text-xs text-muted">
                          Cuota: {formatCurrency(d.installmentAmount, currency)} · Vence día {d.dueDay}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            debts: prev.debts.filter((x) => x.id !== d.id),
                          }))
                        }
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <ProgressBar value={pct} />
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted">
                        Pagadas: {d.installmentsPaid}/{d.installmentsTotal}
                      </span>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            debts: prev.debts.map((x) =>
                              x.id === d.id
                                ? { ...x, installmentsPaid: Math.min(x.installmentsTotal, x.installmentsPaid + 1) }
                                : x
                            ),
                          }))
                        }
                        className="btn-ghost text-xs py-1 px-2.5"
                      >
                        + Marcar cuota paga
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'ahorros' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!sName.trim() || !sTarget) return;
              setState((prev) => ({
                ...prev,
                savingGoals: [
                  ...prev.savingGoals,
                  { id: uid('sav'), name: sName.trim(), target: Number(sTarget), saved: Number(sSaved) || 0 },
                ],
              }));
              setSName('');
              setSTarget('');
              setSSaved('0');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Meta de ahorro" className="input-paper" />
            <input type="number" value={sTarget} onChange={(e) => setSTarget(e.target.value)} placeholder="Objetivo ARS" className="input-paper" />
            <input type="number" value={sSaved} onChange={(e) => setSSaved(e.target.value)} placeholder="Ahorrado hoy" className="input-paper" />
            <button type="submit" className="btn-sage">Crear meta</button>
          </form>
          {state.savingGoals.length === 0 ? (
            <EmptyState title="Sin metas de ahorro" description="Definí objetivos como viaje, notebook, fondo de reserva o lo que necesites." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.savingGoals.map((sg) => {
                const pct = sg.target > 0 ? Math.round((sg.saved / sg.target) * 100) : 0;
                return (
                  <div key={sg.id} className="card-paper p-4 space-y-2.5">
                    <div className="flex justify-between">
                      <div>
                        <h4 className="font-medium text-ink">{sg.name}</h4>
                        <p className="text-xs font-mono text-muted">
                          {formatCurrency(sg.saved, currency)} / {formatCurrency(sg.target, currency)}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            savingGoals: prev.savingGoals.filter((x) => x.id !== sg.id),
                          }))
                        }
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <ProgressBar value={pct} />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={sg.saved}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            savingGoals: prev.savingGoals.map((x) =>
                              x.id === sg.id ? { ...x, saved: Number(e.target.value) || 0 } : x
                            ),
                          }))
                        }
                        className="input-paper text-xs py-1 flex-1"
                      />
                      <span className="font-mono text-xs text-sage self-center">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
