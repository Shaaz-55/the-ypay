import { uid, addDays, calcPenalty } from '../utils/helpers';

const today = new Date().toISOString();
const ago = (days) => addDays(today, -days);

export function buildSeedState() {
  const user = {
    id: 'me',
    name: 'Arjun Kapoor',
    email: 'arjun.kapoor@example.com',
    balance: 76241,
  };

  const friends = [
    { id: 'priya', name: 'Priya Sharma', bannedFromGroups: false },
    { id: 'rohan', name: 'Rohan Verma', bannedFromGroups: false },
    { id: 'sneha', name: 'Sneha Iyer', bannedFromGroups: false },
    { id: 'karan', name: 'Karan Mehta', bannedFromGroups: false },
  ];

  const transactions = [
    { id: uid('tx'), type: 'income', title: 'Salary Credit', amount: 64200, date: ago(18), category: 'Income' },
    { id: uid('tx'), type: 'income', title: 'Money Added to Wallet', amount: 10000, date: ago(15), category: 'Top-up' },
    { id: uid('tx'), type: 'income', title: 'Money Added to Wallet', amount: 10000, date: ago(14), category: 'Top-up' },
    { id: uid('tx'), type: 'expense', title: 'Sent to Priya Sharma', amount: -1000, date: ago(13), category: 'Transfer' },
    { id: uid('tx'), type: 'expense', title: 'Swiggy', amount: -620, date: ago(9), category: 'Food' },
    { id: uid('tx'), type: 'expense', title: 'Amazon', amount: -3499, date: ago(7), category: 'Shopping' },
    { id: uid('tx'), type: 'expense', title: 'Zepto', amount: -840, date: ago(6), category: 'Groceries' },
    { id: uid('tx'), type: 'expense', title: 'Fund Contribution — Flatmates 4B', amount: -2000, date: ago(20), category: 'Fund' },
  ];

  // ── Flatmates 4B: a fund group with one CLEAR, one ACTIVE, one DEFAULTED member ──
  const rohanPrincipal = 4000;
  const rohanPenalty = calcPenalty(rohanPrincipal);

  const flatmates = {
    id: 'grp_flatmates',
    name: 'Flatmates 4B',
    memberIds: ['me', 'priya', 'rohan', 'sneha'],
    fundEnabled: true,
    fundConfig: {
      monthlyContribution: 2000,
      withdrawalCap: 5000,
      repaymentDeadlineDays: 15,
    },
    fundMembers: {
      me: { totalContributed: 2000, activeWithdrawal: null },
      priya: {
        totalContributed: 2000,
        activeWithdrawal: {
          id: uid('wd'),
          amount: 3000,
          remaining: 3000,
          dateBorrowed: ago(10),
          dueDate: addDays(ago(10), 15), // 5 days still left
          defaulted: false,
        },
      },
      rohan: {
        totalContributed: 2000,
        activeWithdrawal: {
          id: uid('wd'),
          amount: rohanPrincipal,
          remaining: rohanPrincipal + rohanPenalty,
          dateBorrowed: ago(25),
          dueDate: addDays(ago(25), 15), // 10 days overdue -> defaulted
          defaulted: true,
          penaltyApplied: true,
          penaltyAmount: rohanPenalty,
        },
      },
      sneha: { totalContributed: 2000, activeWithdrawal: null },
    },
    fundLedger: [
      { id: uid('fl'), memberId: 'me', type: 'contribution', amount: 2000, date: ago(20) },
      { id: uid('fl'), memberId: 'priya', type: 'contribution', amount: 2000, date: ago(20) },
      { id: uid('fl'), memberId: 'rohan', type: 'contribution', amount: 2000, date: ago(25) },
      { id: uid('fl'), memberId: 'sneha', type: 'contribution', amount: 2000, date: ago(20) },
      { id: uid('fl'), memberId: 'rohan', type: 'withdrawal', amount: rohanPrincipal, date: ago(25) },
      { id: uid('fl'), memberId: 'priya', type: 'withdrawal', amount: 3000, date: ago(10) },
      { id: uid('fl'), memberId: 'rohan', type: 'penalty', amount: rohanPenalty, date: today },
    ],
    splits: [],
  };

  // mark Rohan globally banned (he's currently defaulted in Flatmates 4B)
  friends.find((f) => f.id === 'rohan').bannedFromGroups = true;

  // ── Goa Trip 2026: a plain split group, fund disabled ──
  const goa = {
    id: 'grp_goa',
    name: 'Goa Trip 2026',
    memberIds: ['me', 'priya', 'rohan'],
    fundEnabled: false,
    fundConfig: null,
    fundMembers: {},
    fundLedger: [],
    splits: [
      {
        id: uid('sp'),
        title: 'Hotel + Cabs',
        totalAmount: 4200,
        paidBy: 'priya',
        shares: { me: 1400, priya: 1400, rohan: 1400 },
        settled: { me: false, priya: true, rohan: false },
        date: ago(12),
      },
    ],
  };

  return {
    user,
    friends,
    groups: [flatmates, goa],
    transactions,
  };
}
