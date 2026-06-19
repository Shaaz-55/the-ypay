import React, { useState } from 'react';
import { PiggyBank, ArrowDownCircle, ArrowUpCircle, ShieldAlert } from 'lucide-react';
import { useApp, computePoolBalance } from '../context/AppContext';
import { formatMoney, formatDate, getFundMemberStatus, amountOwed } from '../utils/helpers';
import { Modal, FundStatusBadge, EmptyState } from './UI';

function nameOf(state, id) {
  if (id === 'me') return state.user.name + ' (you)';
  const f = state.friends.find((fr) => fr.id === id);
  return f ? f.name : 'Unknown';
}

export function EnableFundModal({ group, onClose }) {
  const { enableFund } = useApp();
  const [monthlyContribution, setMonthlyContribution] = useState(2000);
  const [withdrawalCap, setWithdrawalCap] = useState(5000);
  const [repaymentDeadlineDays, setRepaymentDeadlineDays] = useState(15);

  function submit(e) {
    e.preventDefault();
    enableFund(group.id, {
      monthlyContribution: Number(monthlyContribution),
      withdrawalCap: Number(withdrawalCap),
      repaymentDeadlineDays: Number(repaymentDeadlineDays),
    });
    onClose();
  }

  return (
    <Modal title="Set up group fund" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label>Monthly contribution per member</label>
          <input type="number" min="1" value={monthlyContribution} onChange={(e) => setMonthlyContribution(e.target.value)} required />
        </div>
        <div className="field">
          <label>Max withdrawal cap (per loan)</label>
          <input type="number" min="1" value={withdrawalCap} onChange={(e) => setWithdrawalCap(e.target.value)} required />
        </div>
        <div className="field">
          <label>Repayment deadline (days)</label>
          <input type="number" min="1" value={repaymentDeadlineDays} onChange={(e) => setRepaymentDeadlineDays(e.target.value)} required />
        </div>
        <p className="muted" style={{ marginBottom: 16 }}>
          Miss the deadline and a 20% penalty is added automatically, plus a ban from joining any other group until fully repaid.
        </p>
        <button className="btn btn-gold btn-block" type="submit">Enable fund</button>
      </form>
    </Modal>
  );
}

export function ContributeModal({ group, memberId, onClose }) {
  const { fundContribute, state } = useApp();
  const [amount, setAmount] = useState(group.fundConfig.monthlyContribution);

  function submit(e) {
    e.preventDefault();
    fundContribute(group.id, memberId, Number(amount));
    onClose();
  }

  return (
    <Modal title={`Contribute to ${group.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="muted" style={{ marginBottom: 14 }}>Contributing as <strong style={{ color: 'var(--text)' }}>{nameOf(state, memberId)}</strong></p>
        <div className="field">
          <label>Amount</label>
          <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
        </div>
        <button className="btn btn-gold btn-block" type="submit">Contribute {formatMoney(amount)}</button>
      </form>
    </Modal>
  );
}

export function WithdrawModal({ group, memberId, onClose }) {
  const { fundWithdraw, state } = useApp();
  const pool = computePoolBalance(group);
  const [amount, setAmount] = useState(Math.min(group.fundConfig.withdrawalCap, pool));

  function submit(e) {
    e.preventDefault();
    fundWithdraw(group.id, memberId, Number(amount));
    onClose();
  }

  return (
    <Modal title={`Borrow from ${group.name} fund`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="muted" style={{ marginBottom: 14 }}>
          Cap per loan: <strong style={{ color: 'var(--gold)' }}>{formatMoney(group.fundConfig.withdrawalCap)}</strong> · Pool available: <strong style={{ color: 'var(--text)' }}>{formatMoney(pool)}</strong>
        </p>
        <div className="field">
          <label>Amount to withdraw</label>
          <input type="number" min="1" max={Math.min(group.fundConfig.withdrawalCap, pool)} value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
        </div>
        <p className="muted" style={{ marginBottom: 16 }}>
          Repay within {group.fundConfig.repaymentDeadlineDays} days, or a 20% penalty applies and you'll be banned from joining other groups until you settle up.
        </p>
        <button className="btn btn-gold btn-block" type="submit">Withdraw {formatMoney(amount)}</button>
      </form>
    </Modal>
  );
}

export function RepayModal({ group, memberId, onClose }) {
  const { fundRepay } = useApp();
  const fm = group.fundMembers[memberId];
  const owed = amountOwed(fm);
  const [amount, setAmount] = useState(owed);

  function submit(e) {
    e.preventDefault();
    fundRepay(group.id, memberId, Number(amount));
    onClose();
  }

  const status = getFundMemberStatus(fm);

  return (
    <Modal title={`Repay ${group.name} fund`} onClose={onClose}>
      <form onSubmit={submit}>
        {status === 'DEFAULTED' && (
          <p className="muted" style={{ color: 'var(--red)', marginBottom: 14 }}>
            <ShieldAlert size={14} style={{ verticalAlign: '-2px' }} /> Includes a 20% penalty for missing the due date.
          </p>
        )}
        <p className="muted" style={{ marginBottom: 14 }}>Total owed: <strong style={{ color: 'var(--text)' }}>{formatMoney(owed)}</strong></p>
        <div className="field">
          <label>Repayment amount</label>
          <input type="number" min="1" max={owed} value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
        </div>
        <button className="btn btn-gold btn-block" type="submit">Repay {formatMoney(amount)}</button>
      </form>
    </Modal>
  );
}

export function FundOverview({ group }) {
  const { state, isBanned } = useApp();
  const [modal, setModal] = useState(null); // { type, memberId }
  const pool = computePoolBalance(group);

  if (!group.fundEnabled) return null;

  return (
    <div className="card" style={{ marginTop: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h3 className="section-title" style={{ margin: 0 }}>Group Fund</h3>
        <div className="badge badge-clear"><PiggyBank size={13} /> Pool: {formatMoney(pool)}</div>
      </div>

      <div className="grid-3" style={{ marginBottom: 22 }}>
        <div className="card stat-card" style={{ background: 'var(--surface-2)' }}>
          <div className="stat-label">Monthly contribution</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(group.fundConfig.monthlyContribution)}</div>
        </div>
        <div className="card stat-card" style={{ background: 'var(--surface-2)' }}>
          <div className="stat-label">Withdrawal cap</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(group.fundConfig.withdrawalCap)}</div>
        </div>
        <div className="card stat-card" style={{ background: 'var(--surface-2)' }}>
          <div className="stat-label">Repay within</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{group.fundConfig.repaymentDeadlineDays} days</div>
        </div>
      </div>

      {group.memberIds.map((id) => {
        const fm = group.fundMembers[id];
        const status = getFundMemberStatus(fm);
        return (
          <div className="list-card" key={id}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14.5 }}>{nameOf(state, id)}</div>
              <div className="muted" style={{ marginTop: 4 }}>
                Contributed {formatMoney(fm?.totalContributed || 0)}
                {fm?.activeWithdrawal ? ` · owes ${formatMoney(amountOwed(fm))}` : ''}
              </div>
              <div style={{ marginTop: 6 }}><FundStatusBadge fm={fm} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-sm" onClick={() => setModal({ type: 'contribute', memberId: id })}>Contribute</button>
              {status === 'CLEAR' && (
                <button className="btn btn-sm btn-gold" onClick={() => setModal({ type: 'withdraw', memberId: id })} disabled={isBanned(id) && id !== 'me' ? false : false}>
                  <ArrowDownCircle size={14} /> Withdraw
                </button>
              )}
              {status !== 'CLEAR' && (
                <button className="btn btn-sm btn-danger" onClick={() => setModal({ type: 'repay', memberId: id })}>
                  <ArrowUpCircle size={14} /> Repay
                </button>
              )}
            </div>
          </div>
        );
      })}

      <FundLedger group={group} />

      {modal?.type === 'contribute' && <ContributeModal group={group} memberId={modal.memberId} onClose={() => setModal(null)} />}
      {modal?.type === 'withdraw' && <WithdrawModal group={group} memberId={modal.memberId} onClose={() => setModal(null)} />}
      {modal?.type === 'repay' && <RepayModal group={group} memberId={modal.memberId} onClose={() => setModal(null)} />}
    </div>
  );
}

export function FundLedger({ group }) {
  const { state } = useApp();
  if (!group.fundLedger.length) return null;
  const labels = { contribution: 'Contributed', withdrawal: 'Withdrew', repayment: 'Repaid', penalty: '20% penalty charged' };
  return (
    <div style={{ marginTop: 18 }}>
      <h4 className="muted" style={{ textTransform: 'uppercase', fontSize: 11, letterSpacing: 1, marginBottom: 10 }}>Fund Ledger</h4>
      {group.fundLedger.slice(0, 8).map((e) => (
        <div className="txn-row" key={e.id} style={{ padding: '10px 0' }}>
          <div className="txn-icon">{e.type === 'penalty' ? <ShieldAlert size={16} color="var(--red)" /> : <PiggyBank size={16} />}</div>
          <div>
            <div className="txn-title" style={{ fontSize: 13.5 }}>{nameOf(state, e.memberId)} — {labels[e.type]}</div>
            <div className="txn-sub">{formatDate(e.date)}</div>
          </div>
          <div className={`txn-amount ${e.type === 'withdrawal' ? 'pos' : 'neg'}`} style={{ fontSize: 13.5 }}>
            {e.type === 'withdrawal' ? '+' : '-'}{formatMoney(e.amount).replace('-', '')}
          </div>
        </div>
      ))}
    </div>
  );
}

export { nameOf };
