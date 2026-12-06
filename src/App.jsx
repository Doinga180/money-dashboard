import { useState, useEffect } from "react";

const INCOME_CATS = [
  { id: "w2",         label: "W-2 Work",    icon: "💼", color: "#00C9A7" },import { useState, useEffect } from "react";

const INCOME_CATS = [
  { id: "w2",         label: "W-2 Work",    icon: "💼", color: "#00C9A7" },
  { id: "sidehustle", label: "Side Hustle", icon: "⚡", color: "#845EF7" },
  { id: "ebay",       label: "eBay Sales",  icon: "📦", color: "#339AF0" },
  { id: "poker",      label: "Poker",       icon: "♠️", color: "#FF6B6B" },
];

const EXPENSE_CATS = [
  { id: "housing",       label: "Housing / Rent",   icon: "🏠", color: "#FF922B" },
  { id: "utilities",     label: "Utilities",        icon: "💡", color: "#FCC419" },
  { id: "food",          label: "Food / Groceries", icon: "🛒", color: "#20C997" },
  { id: "transport",     label: "Transportation",   icon: "🚗", color: "#74C0FC" },
  { id: "insurance",     label: "Insurance",        icon: "🛡️", color: "#DA77F2" },
  { id: "subscriptions", label: "Yearly / Other",   icon: "📅", color: "#FF6B6B" },
  { id: "other",         label: "Other Bills",      icon: "📋", color: "#94A3B8" },
];

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TABS = ["Dashboard","Accounts","Credit Card","Income","Expenses","Recurring","401(k)"];
const TAB_ICONS = ["📊","🏦","💳","💵","📋","🔁","🏦"];
const BILL_ICONS = ["📺","📡","🌐","💧","⚡","🔥","🏠","📱","🎵","🎮","🚗","🛡️","💊","🐾","📰","☁️","🏋️","💳"];

const INIT = {
  incomeEntries: [],
  expenseEntries: [],
  k401Entries: [],
  recurringBills: [],
  recurringLog: {},
  ccStatementDay: 15,
  ccLimit: 5000,
  ccCashbackRate: 3,
  checkingBalance: 0,
  checking2Balance: 0,
  ccBalance: 0,
  k401AccountBalance: 0,
  fidelityBalance: 0,
  pokerBankroll: 0,
  payments: [],
};

const fmt = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(n || 0));
const fmtFull = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n || 0);

const FREQS = [
  { every: 1,  label: "Monthly" },
  { every: 3,  label: "Every 3 months" },
  { every: 6,  label: "Every 6 months" },
  { every: 12, label: "Yearly" },
];
const billEvery = (b) => b.every || 1;
const isDueInMonth = (b, m) => billEvery(b) === 1 || (((m - (b.startMonth || 0)) % billEvery(b)) + 12) % 12 === 0;
const paidAmount = (log, b, key) => typeof log[key] === "number" ? log[key] : b.amount;
// Recurring bills marked paid this month (counted in Dashboard "Bills Out")
const recurringPaidThisMonth = (state, m, y) => (state.recurringBills || []).reduce((sum, b) => {
  const key = `${b.id}-${y}-${m}`;
  const log = state.recurringLog || {};
  return log[key] ? sum + paidAmount(log, b, key) : sum;
}, 0);

function load() {
  try { return { ...INIT, ...JSON.parse(localStorage.getItem("fin_v3") || "{}") }; }
  catch { return INIT; }
}

function Card({ children, style = {} }) {
  return <div style={{ background: "#1A1F2E", border: "1px solid #2D3548", borderRadius: 12, padding: "16px 18px", ...style }}>{children}</div>;
}

function SectionHead({ label, color = "#00C9A7" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
      <div style={{ width: 3, height: 20, background: color, borderRadius: 2 }} />
      <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color, letterSpacing: 1 }}>{label}</h2>
    </div>
  );
}

function Pill({ active, color = "#00C9A7", onClick, children }) {
  return (
    <button onClick={onClick} style={{
      background: active ? color : "#1A1F2E", border: `1px solid ${active ? color : "#2D3548"}`,
      color: active ? "#0A0E1A" : "#94A3B8", borderRadius: 20, padding: "5px 13px",
      cursor: "pointer", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap"
    }}>{children}</button>
  );
}

function Label({ children }) {
  return <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 5, marginTop: 14 }}>{children}</div>;
}

function iStyle(extra = {}) {
  return { width: "100%", background: "#0F1320", border: "1px solid #2D3548", color: "#F1F5F9", borderRadius: 8, padding: "9px 12px", fontSize: 14, outline: "none", boxSizing: "border-box", ...extra };
}

function Modal({ title, icon, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, backdropFilter: "blur(4px)", padding: 16 }}>
      <div style={{ background: "#1A1F2E", border: "1px solid #2D3548", borderRadius: 16, padding: 28, width: "100%", maxWidth: 380, boxShadow: "0 24px 60px rgba(0,0,0,0.6)" }}>
        <div style={{ fontSize: 24, marginBottom: 2 }}>{icon}</div>
        <h3 style={{ color: "#F1F5F9", margin: "0 0 20px", fontSize: 18 }}>{title}</h3>
        {children}
        <button onClick={onClose} style={{ marginTop: 12, width: "100%", background: "transparent", border: "1px solid #2D3548", color: "#64748B", borderRadius: 8, padding: 10, cursor: "pointer", fontSize: 13 }}>Cancel</button>
      </div>
    </div>
  );
}

function SaveBtn({ color, label, onClick }) {
  return <button onClick={onClick} style={{ marginTop: 16, width: "100%", background: color, border: "none", color: "#fff", borderRadius: 8, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>{label}</button>;
}

function Dashboard({ state }) {
  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear(), today = now.getDate();
  const inc = state.incomeEntries.filter(e => e.month === m && e.year === y).reduce((s,e) => s+e.amount, 0);
  const exp = state.expenseEntries.filter(e => e.month === m && e.year === y).reduce((s,e) => s+e.amount, 0) + recurringPaidThisMonth(state, m, y);
  const k = state.k401Entries.filter(e => e.month === m && e.year === y).reduce((s,e) => s+e.amount, 0);
  const net = inc - exp - k;
  const util = state.ccLimit > 0 ? Math.round((state.ccBalance / state.ccLimit) * 100) : 0;
  const utilColor = util <= 10 ? "#00C9A7" : util <= 29 ? "#FCC419" : "#FF6B6B";
  const closeDay = state.ccStatementDay;
  const daysUntil = closeDay >= today ? closeDay - today : Math.ceil((new Date(y, m+1, closeDay) - now) / 86400000);
  const totalCashback = state.expenseEntries.reduce((s,e) => s+e.amount, 0) * (state.ccCashbackRate / 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label={`${MONTHS[m]} ${y} SNAPSHOT`} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {[
          { label: "Income In",  value: inc, color: "#00C9A7", icon: "↑" },
          { label: "Bills Out",  value: exp, color: "#FF6B6B", icon: "↓" },
          { label: "401(k) Out", value: k,   color: "#845EF7", icon: "🏦" },
          { label: "Net Cash",   value: net, color: net >= 0 ? "#00C9A7" : "#FF6B6B", icon: net >= 0 ? "✓" : "!" },
        ].map(c => (
          <Card key={c.label} style={{ textAlign: "center", padding: "14px 10px" }}>
            <div style={{ fontSize: 18 }}>{c.icon}</div>
            <div style={{ color: c.color, fontSize: 20, fontWeight: 800, fontFamily: "monospace", margin: "4px 0" }}>{fmt(c.value)}</div>
            <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>{c.label.toUpperCase()}</div>
          </Card>
        ))}
      </div>
      <SectionHead label="ACCOUNTS" color="#339AF0" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Card style={{ borderColor: "#339AF033" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>WEALTHFRONT</div>
          <div style={{ color: "#339AF0", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.checkingBalance)}</div>
        </Card>
        <Card style={{ borderColor: "#20C99733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>COMM. CHOICE CU</div>
          <div style={{ color: "#20C997", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.checking2Balance || 0)}</div>
        </Card>
        <Card style={{ borderColor: "#845EF733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>PAYPAL CC</div>
          <div style={{ color: "#845EF7", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.ccBalance)}</div>
          <div style={{ color: utilColor, fontSize: 10, marginTop: 4 }}>{util}% utilized</div>
        </Card>
        <Card style={{ borderColor: "#845EF733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>401(k) BALANCE</div>
          <div style={{ color: "#845EF7", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.k401AccountBalance || 0)}</div>
        </Card>
        <Card style={{ borderColor: "#00C9A733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>FIDELITY BROKERAGE ACCOUNT</div>
          <div style={{ color: "#00C9A7", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.fidelityBalance || 0)}</div>
        </Card>
        <Card style={{ borderColor: "#FF6B6B33" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>POKER BANKROLL COH</div>
          <div style={{ color: "#FF6B6B", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.pokerBankroll || 0)}</div>
        </Card>
      </div>
      <Card style={{ borderColor: daysUntil <= 5 ? "#FF6B6B55" : "#2D3548" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#F1F5F9", fontSize: 13, fontWeight: 600 }}>📅 Statement closes the {closeDay}{closeDay===1?"st":closeDay===2?"nd":closeDay===3?"rd":"th"}</div>
            <div style={{ color: daysUntil <= 5 ? "#FF6B6B" : "#64748B", fontSize: 12, marginTop: 3 }}>{Math.ceil(daysUntil)} days away — pay before this date</div>
          </div>
          <div style={{ background: "#0F1320", border: "1px solid #2D3548", borderRadius: 8, padding: "6px 12px", color: daysUntil <= 5 ? "#FF6B6B" : "#64748B", fontSize: 18, fontWeight: 800 }}>{Math.ceil(daysUntil)}d</div>
        </div>
        <div style={{ marginTop: 10, background: "#0F1320", borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ color: "#64748B", fontSize: 11 }}>Pay down to under <span style={{ color: "#00C9A7", fontWeight: 700 }}>{fmt(state.ccLimit * 0.1)}</span> before closing date to stay under 10%</div>
        </div>
      </Card>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>TOTAL CASHBACK EARNED</div>
            <div style={{ color: "#FCC419", fontSize: 24, fontWeight: 800, fontFamily: "monospace", marginTop: 2 }}>{fmtFull(totalCashback)}</div>
            <div style={{ color: "#64748B", fontSize: 11, marginTop: 4 }}>at {state.ccCashbackRate}% on tracked expenses</div>
          </div>
          <div style={{ fontSize: 28 }}>💰</div>
        </div>
      </Card>
    </div>
  );
}

function CheckingTab({ state, setState }) {
  const [showEdit, setShowEdit] = useState(false);
  const [showEdit2, setShowEdit2] = useState(false);
  const [bal, setBal] = useState("");
  const [bal2, setBal2] = useState("");
  const [editOther, setEditOther] = useState(null); // "fidelityBalance" | "pokerBankroll"
  const [otherBal, setOtherBal] = useState("");
  const OTHER = { fidelityBalance: { label: "Fidelity Brokerage Account", icon: "📈", color: "#00C9A7" }, pokerBankroll: { label: "Poker Bankroll COH", icon: "♠️", color: "#FF6B6B" } };
  const [showPayment, setShowPayment] = useState(false);
  const [payAmt, setPayAmt] = useState("");
  const [payNote, setPayNote] = useState("");
  const recentPayments = (state.payments || []).filter(p => p.from === "checking").slice(-10).reverse();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="ACCOUNTS" color="#339AF0" />
      <Card style={{ borderColor: "#339AF033" }}>
        <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>WEALTHFRONT</div>
        <div style={{ color: "#339AF0", fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "6px 0" }}>{fmtFull(state.checkingBalance)}</div>
        <button onClick={() => { setBal(state.checkingBalance); setShowEdit(true); }} style={{ background: "#339AF022", border: "1px solid #339AF044", color: "#339AF0", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Update Balance</button>
      </Card>
      <Card style={{ borderColor: "#20C99733" }}>
        <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>COMMUNITY CHOICE CU</div>
        <div style={{ color: "#20C997", fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "6px 0" }}>{fmtFull(state.checking2Balance || 0)}</div>
        <button onClick={() => { setBal2(state.checking2Balance || 0); setShowEdit2(true); }} style={{ background: "#20C99722", border: "1px solid #20C99744", color: "#20C997", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Update Balance</button>
      </Card>
      {Object.entries(OTHER).map(([key, o]) => (
        <Card key={key} style={{ borderColor: o.color + "33" }}>
          <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>{o.label.toUpperCase()}</div>
          <div style={{ color: o.color, fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "6px 0" }}>{fmtFull(state[key] || 0)}</div>
          {key === "pokerBankroll" && <div style={{ color: "#64748B", fontSize: 11, marginBottom: 8 }}>Cash in the safe. Poker results on the Income tab update this.</div>}
          <button onClick={() => { setOtherBal(state[key] || 0); setEditOther(key); }} style={{ background: o.color + "22", border: `1px solid ${o.color}44`, color: o.color, borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Update Balance</button>
        </Card>
      ))}
      <button onClick={() => setShowPayment(true)} style={{ background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>💳 Record CC Payment (Wealthfront → PayPal CC)</button>
      {recentPayments.length > 0 && (
        <Card>
          <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>RECENT PAYMENTS</div>
          {recentPayments.map(p => (
            <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid #2D3548" }}>
              <div><div style={{ color: "#CBD5E1", fontSize: 13 }}>{p.note || "CC Payment"}</div><div style={{ color: "#64748B", fontSize: 11 }}>{p.date}</div></div>
              <div style={{ color: "#FF6B6B", fontWeight: 700, fontFamily: "monospace" }}>-{fmt(p.amount)}</div>
            </div>
          ))}
        </Card>
      )}
      {showEdit && (
        <Modal title="Update Wealthfront" icon="🏦" onClose={() => setShowEdit(false)}>
          <Label>BALANCE ($)</Label>
          <input autoFocus type="number" value={bal} onChange={e => setBal(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <SaveBtn color="#339AF0" label="Save" onClick={() => { setState(s => ({ ...s, checkingBalance: +bal })); setShowEdit(false); }} />
        </Modal>
      )}
      {showEdit2 && (
        <Modal title="Update Community Choice CU" icon="🏦" onClose={() => setShowEdit2(false)}>
          <Label>BALANCE ($)</Label>
          <input autoFocus type="number" value={bal2} onChange={e => setBal2(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <SaveBtn color="#20C997" label="Save" onClick={() => { setState(s => ({ ...s, checking2Balance: +bal2 })); setShowEdit2(false); }} />
        </Modal>
      )}
      {editOther && (
        <Modal title={`Update ${OTHER[editOther].label}`} icon={OTHER[editOther].icon} onClose={() => setEditOther(null)}>
          <Label>BALANCE ($)</Label>
          <input autoFocus type="number" value={otherBal} onChange={e => setOtherBal(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <SaveBtn color={OTHER[editOther].color} label="Save" onClick={() => { if (otherBal === "" || isNaN(+otherBal)) return; setState(s => ({ ...s, [editOther]: +otherBal })); setEditOther(null); }} />
        </Modal>
      )}
      {showPayment && (
        <Modal title="Pay Credit Card" icon="💳" onClose={() => setShowPayment(false)}>
          <Label>PAYMENT AMOUNT ($)</Label>
          <input autoFocus type="number" placeholder="0" value={payAmt} onChange={e => setPayAmt(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>NOTE (optional)</Label>
          <input type="text" placeholder="e.g. autopay..." value={payNote} onChange={e => setPayNote(e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Record Payment" onClick={() => {
            if (!payAmt || isNaN(+payAmt)) return;
            const amt = +payAmt;
            setState(s => ({ ...s, checkingBalance: s.checkingBalance - amt, ccBalance: Math.max(0, s.ccBalance - amt), payments: [...(s.payments||[]), { id: Date.now(), amount: amt, from: "checking", to: "paypal_cc", note: payNote || "CC Payment", date: new Date().toLocaleDateString() }] }));
            setShowPayment(false); setPayAmt(""); setPayNote("");
          }} />
        </Modal>
      )}
    </div>
  );
}

function CreditCardTab({ state, setState }) {
  const [showSettings, setShowSettings] = useState(false);
  const [showCharge, setShowCharge] = useState(false);
  const [closeDay, setCloseDay] = useState(state.ccStatementDay);
  const [limit, setLimit] = useState(state.ccLimit);
  const [rate, setRate] = useState(state.ccCashbackRate);
  const [chargeAmt, setChargeAmt] = useState("");
  const [chargeNote, setChargeNote] = useState("");
  const [showRewards, setShowRewards] = useState(false);
  const [rewardAmt, setRewardAmt] = useState("");
  const util = state.ccLimit > 0 ? (state.ccBalance / state.ccLimit) * 100 : 0;
  const utilColor = util <= 10 ? "#00C9A7" : util <= 29 ? "#FCC419" : "#FF6B6B";
  const totalCashback = state.expenseEntries.reduce((s,e) => s+e.amount, 0) * (state.ccCashbackRate / 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="PAYPAL CREDIT CARD" color="#845EF7" />
      <Card style={{ borderColor: "#845EF733" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>CURRENT BALANCE</div>
            <div style={{ color: "#845EF7", fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "4px 0" }}>{fmtFull(state.ccBalance)}</div>
            <div style={{ color: "#64748B", fontSize: 12 }}>of {fmt(state.ccLimit)} limit</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: utilColor, fontSize: 28, fontWeight: 800 }}>{Math.round(util)}%</div>
            <div style={{ color: "#64748B", fontSize: 11 }}>utilized</div>
          </div>
        </div>
        <div style={{ marginTop: 12, background: "#0F1320", borderRadius: 99, height: 8, overflow: "hidden" }}>
          <div style={{ width: `${Math.min(util,100)}%`, height: "100%", background: utilColor, borderRadius: 99 }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ color: "#00C9A7", fontSize: 10 }}>0% ideal</span>
          <span style={{ color: "#FCC419", fontSize: 10 }}>10% good</span>
          <span style={{ color: "#FF6B6B", fontSize: 10 }}>30% high</span>
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>CASHBACK RATE</div><div style={{ color: "#FCC419", fontSize: 26, fontWeight: 800, marginTop: 4 }}>{state.ccCashbackRate}%</div></Card>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>TOTAL EARNED</div><div style={{ color: "#FCC419", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(totalCashback)}</div></Card>
      </div>
      <Card><div style={{ color: "#F1F5F9", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>📅 Statement Closes: Day {state.ccStatementDay} of each month</div><div style={{ color: "#64748B", fontSize: 12 }}>Pay before this date to minimize reported utilization.</div></Card>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={() => setShowCharge(true)} style={{ flex: 2, background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>+ Log a Charge</button>
        <button onClick={() => { setCloseDay(state.ccStatementDay); setLimit(state.ccLimit); setRate(state.ccCashbackRate); setShowSettings(true); }} style={{ flex: 1, background: "transparent", border: "1px solid #2D3548", color: "#64748B", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 13 }}>⚙️ Settings</button>
      </div>
      <button onClick={() => { setRewardAmt(""); setShowRewards(true); }} style={{ background: "#FCC41922", border: "1px solid #FCC41944", color: "#FCC419", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>🎁 Pay with Rewards</button>
      {showRewards && (
        <Modal title="Pay with Rewards" icon="🎁" onClose={() => setShowRewards(false)}>
          <Label>REWARDS AMOUNT ($)</Label>
          <input autoFocus type="number" placeholder="0.00" step="0.01" value={rewardAmt} onChange={e => setRewardAmt(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <div style={{ color: "#64748B", fontSize: 12, marginTop: 8 }}>Lowers the card balance only. Wealthfront is not touched.</div>
          <SaveBtn color="#FCC419" label="Apply to Card Balance" onClick={() => {
            if (!rewardAmt || isNaN(+rewardAmt)) return;
            const amt = +rewardAmt;
            setState(s => ({ ...s, ccBalance: Math.max(0, s.ccBalance - amt), payments: [...(s.payments||[]), { id: Date.now(), amount: amt, from: "rewards", to: "paypal_cc", note: "Paid with rewards", date: new Date().toLocaleDateString() }] }));
            setShowRewards(false);
          }} />
        </Modal>
      )}
      {showCharge && (
        <Modal title="Log CC Charge" icon="💳" onClose={() => setShowCharge(false)}>
          <Label>AMOUNT ($)</Label>
          <input autoFocus type="number" placeholder="0" value={chargeAmt} onChange={e => setChargeAmt(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>DESCRIPTION</Label>
          <input type="text" placeholder="e.g. Xfinity, groceries..." value={chargeNote} onChange={e => setChargeNote(e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Record Charge" onClick={() => {
            if (!chargeAmt || isNaN(+chargeAmt)) return;
            setState(s => ({ ...s, ccBalance: s.ccBalance + +chargeAmt, payments: [...(s.payments||[]), { id: Date.now(), amount: +chargeAmt, from: "expense", to: "paypal_cc", note: chargeNote || "CC Charge", date: new Date().toLocaleDateString() }] }));
            setShowCharge(false); setChargeAmt(""); setChargeNote("");
          }} />
        </Modal>
      )}
      {showSettings && (
        <Modal title="Card Settings" icon="⚙️" onClose={() => setShowSettings(false)}>
          <Label>STATEMENT CLOSING DAY (1-28)</Label>
          <input type="number" min="1" max="28" value={closeDay} onChange={e => setCloseDay(+e.target.value)} style={iStyle()} />
          <Label>CREDIT LIMIT ($)</Label>
          <input type="number" value={limit} onChange={e => setLimit(+e.target.value)} style={iStyle()} />
          <Label>CASHBACK RATE (%)</Label>
          <input type="number" step="0.5" value={rate} onChange={e => setRate(+e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Save Settings" onClick={() => { setState(s => ({ ...s, ccStatementDay: closeDay, ccLimit: limit, ccCashbackRate: rate })); setShowSettings(false); }} />
        </Modal>
      )}
    </div>
  );
}

function IncomeTab({ state, setState }) {
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [isLoss, setIsLoss] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth());
  const year = new Date().getFullYear();
  const [filterM, setFilterM] = useState("all");
  const filtered = filterM === "all" ? state.incomeEntries : state.incomeEntries.filter(e => e.month === +filterM && e.year === year);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="INCOME" color="#00C9A7" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Pill active={filterM === "all"} onClick={() => setFilterM("all")}>All</Pill>
        {MONTHS.map((m,i) => <Pill key={i} active={filterM===i} onClick={() => setFilterM(i)}>{m}</Pill>)}
      </div>
      {INCOME_CATS.map(cat => {
        const entries = filtered.filter(e => e.category === cat.id);
        const total = entries.reduce((s,e) => s+e.amount, 0);
        return (
          <Card key={cat.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 20 }}>{cat.icon}</span>
                <div>
                  <div style={{ color: "#F1F5F9", fontSize: 14, fontWeight: 600 }}>{cat.label}</div>
                  <div style={{ color: cat.color, fontSize: 18, fontWeight: 800, fontFamily: "monospace" }}>{total < 0 ? "-" : ""}{fmt(total)}</div>
                </div>
              </div>
              <button onClick={() => { setModal(cat.id); setMonth(new Date().getMonth()); setAmount(""); setNote(""); setIsLoss(false); }} style={{ background: cat.color+"22", border: `1px solid ${cat.color}44`, color: cat.color, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>+ Add</button>
            </div>
            {entries.slice().reverse().map(e => (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #1A1F2E", marginTop: 4 }}>
                <span style={{ color: "#94A3B8", fontSize: 12 }}>{MONTHS[e.month]} {e.year}{e.note ? ` - ${e.note}` : ""}</span>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ color: cat.color, fontWeight: 700, fontFamily: "monospace", fontSize: 13 }}>{e.amount < 0 ? "-" : ""}{fmt(e.amount)}</span>
                  <button onClick={() => setState(s => ({ ...s, incomeEntries: s.incomeEntries.filter(x => x.id !== e.id), ...(e.to === "bankroll" ? { pokerBankroll: (s.pokerBankroll||0) - e.amount } : { checkingBalance: s.checkingBalance - e.amount }) }))} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 14 }}>x</button>
                </div>
              </div>
            ))}
          </Card>
        );
      })}
      {modal && (() => {
        const cat = INCOME_CATS.find(c => c.id === modal);
        return (
          <Modal title={`Add ${cat.label} Income`} icon={cat.icon} onClose={() => setModal(null)}>
            <Label>MONTH</Label>
            <select value={month} onChange={e => setMonth(+e.target.value)} style={iStyle()}>
              {MONTHS.map((m,i) => <option key={i} value={i}>{m} {year}</option>)}
            </select>
            {modal === "poker" && <>
              <Label>RESULT</Label>
              <div style={{ display: "flex", gap: 6 }}>
                {[{ v: false, l: "Win" }, { v: true, l: "Loss" }].map(o => (
                  <button key={o.l} onClick={() => setIsLoss(o.v)} style={{ flex: 1, background: isLoss===o.v ? cat.color+"33" : "#0F1320", border: `1px solid ${isLoss===o.v ? cat.color : "#2D3548"}`, color: isLoss===o.v ? cat.color : "#64748B", borderRadius: 8, padding: "8px 4px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{o.l}</button>
                ))}
              </div>
            </>}
            <Label>AMOUNT ($)</Label>
            <input autoFocus type="number" placeholder="0.00" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
            <Label>NOTE (optional)</Label>
            <input type="text" placeholder={modal === "poker" ? "e.g. 1/3 session..." : "e.g. Paycheck..."} value={note} onChange={e => setNote(e.target.value)} style={iStyle()} />
            <SaveBtn color={cat.color} label={modal === "poker" ? "Save - Update Bankroll COH" : "Save - Add to Wealthfront"} onClick={() => {
              if (!amount || isNaN(+amount)) return;
              if (modal === "poker") {
                const amt = Math.abs(+amount) * (isLoss ? -1 : 1);
                setState(s => ({ ...s, incomeEntries: [...s.incomeEntries, { id: Date.now(), category: modal, type: "income", amount: amt, note, month: +month, year, to: "bankroll" }], pokerBankroll: (s.pokerBankroll||0) + amt }));
                setModal(null); return;
              }
              setState(s => ({ ...s, incomeEntries: [...s.incomeEntries, { id: Date.now(), category: modal, type: "income", amount: +amount, note, month: +month, year }], checkingBalance: s.checkingBalance + +amount }));
              setModal(null);
            }} />
          </Modal>
        );
      })()}
    </div>
  );
}

function ExpensesTab({ state, setState }) {
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [month, setMonth] = useState(new Date().getMonth());
  const [payFrom, setPayFrom] = useState("cc");
  const year = new Date().getFullYear();
  const [filterM, setFilterM] = useState(new Date().getMonth());
  const filtered = state.expenseEntries.filter(e => e.month === filterM && e.year === year);
  const total = filtered.reduce((s,e) => s+e.amount, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="EXPENSES" color="#FF6B6B" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {MONTHS.map((m,i) => <Pill key={i} active={filterM===i} color="#FF6B6B" onClick={() => setFilterM(i)}>{m}</Pill>)}
      </div>
      <Card style={{ borderColor: "#FF6B6B33", padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#64748B", fontSize: 13 }}>{MONTHS[filterM]} total</span>
          <span style={{ color: "#FF6B6B", fontWeight: 800, fontFamily: "monospace" }}>{fmt(total)}</span>
        </div>
      </Card>
      {EXPENSE_CATS.map(cat => {
        const entries = filtered.filter(e => e.category === cat.id);
        const catTotal = entries.reduce((s,e) => s+e.amount, 0);
        const isRent = cat.id === "housing";
        return (
          <Card key={cat.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 20 }}>{cat.icon}</span>
                <div>
                  <div style={{ color: "#F1F5F9", fontSize: 14, fontWeight: 600 }}>{cat.label}</div>
                  <div style={{ color: catTotal > 0 ? cat.color : "#475569", fontSize: 16, fontWeight: 800, fontFamily: "monospace" }}>{fmt(catTotal)}</div>
                </div>
              </div>
              <button onClick={() => { setModal(cat.id); setMonth(filterM); setAmount(""); setNote(""); setPayFrom(isRent ? "checking" : "cc"); }} style={{ background: cat.color+"22", border: `1px solid ${cat.color}44`, color: cat.color, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>+ Add</button>
            </div>
            {entries.map(e => (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #1A1F2E", marginTop: 4 }}>
                <div>
                  <span style={{ color: "#64748B", fontSize: 12 }}>{e.note || "-"}</span>
                  <span style={{ color: "#475569", fontSize: 10, marginLeft: 6 }}>{e.payFrom === "cc" ? "CC" : e.payFrom === "checking2" ? "CCCU" : "Wealthfront"}</span>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ color: cat.color, fontWeight: 700, fontFamily: "monospace", fontSize: 12 }}>{fmt(e.amount)}</span>
                  <button onClick={() => setState(s => {
                    const entry = s.expenseEntries.find(x => x.id === e.id);
                    const pf = entry?.payFrom || "cc";
                    return { ...s, expenseEntries: s.expenseEntries.filter(x => x.id !== e.id), ccBalance: pf === "cc" ? Math.max(0, s.ccBalance - e.amount) : s.ccBalance, checkingBalance: pf === "checking" ? s.checkingBalance + e.amount : s.checkingBalance, checking2Balance: pf === "checking2" ? (s.checking2Balance||0) + e.amount : s.checking2Balance };
                  })} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 14 }}>x</button>
                </div>
              </div>
            ))}
          </Card>
        );
      })}
      {modal && (() => {
        const cat = EXPENSE_CATS.find(c => c.id === modal);
        const isRent = modal === "housing";
        return (
          <Modal title={`Add ${cat.label}`} icon={cat.icon} onClose={() => setModal(null)}>
            <Label>MONTH</Label>
            <select value={month} onChange={e => setMonth(+e.target.value)} style={iStyle()}>
              {MONTHS.map((m,i) => <option key={i} value={i}>{m} {year}</option>)}
            </select>
            <Label>AMOUNT ($)</Label>
            <input autoFocus type="number" placeholder="0.00" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
            <Label>NOTE (optional)</Label>
            <input type="text" placeholder="e.g. Xfinity..." value={note} onChange={e => setNote(e.target.value)} style={iStyle()} />
            {isRent ? (
              <div style={{ marginTop: 14, background: "#0F1320", borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ color: "#339AF0", fontSize: 12, fontWeight: 600 }}>Paid from: Wealthfront (rent only)</div>
              </div>
            ) : (
              <>
                <Label>PAY FROM</Label>
                <div style={{ display: "flex", gap: 8 }}>
                  {[{ val: "cc", label: "PayPal CC" }, { val: "checking", label: "Wealthfront" }, { val: "checking2", label: "CCCU" }].map(opt => (
                    <button key={opt.val} onClick={() => setPayFrom(opt.val)} style={{ flex: 1, background: payFrom===opt.val ? cat.color+"33" : "#0F1320", border: `1px solid ${payFrom===opt.val ? cat.color : "#2D3548"}`, color: payFrom===opt.val ? cat.color : "#64748B", borderRadius: 8, padding: "8px 4px", cursor: "pointer", fontSize: 11, fontWeight: 600 }}>{opt.label}</button>
                  ))}
                </div>
              </>
            )}
            <SaveBtn color={cat.color} label={`Save - ${isRent ? "Deduct from Wealthfront" : payFrom === "cc" ? "Add to CC Balance" : payFrom === "checking2" ? "Deduct from CCCU" : "Deduct from Wealthfront"}`} onClick={() => {
              if (!amount || isNaN(+amount)) return;
              const amt = +amount;
              const pf = isRent ? "checking" : payFrom;
              setState(s => ({ ...s, expenseEntries: [...s.expenseEntries, { id: Date.now(), category: modal, type: "expense", amount: amt, note, month: +month, year, payFrom: pf }], ccBalance: pf === "cc" ? s.ccBalance + amt : s.ccBalance, checkingBalance: pf === "checking" ? s.checkingBalance - amt : s.checkingBalance, checking2Balance: pf === "checking2" ? (s.checking2Balance||0) - amt : s.checking2Balance }));
              setModal(null);
            }} />
          </Modal>
        );
      })()}
    </div>
  );
}

function RecurringTab({ state, setState }) {
  const now = new Date();
  const thisMonth = now.getMonth(), thisYear = now.getFullYear(), today = now.getDate();
  const [showAdd, setShowAdd] = useState(false);
  const [editBill, setEditBill] = useState(null);
  const [fName, setFName] = useState("");
  const [fAmount, setFAmount] = useState("");
  const [fCat, setFCat] = useState("subscriptions");
  const [fDue, setFDue] = useState(1);
  const [fIcon, setFIcon] = useState("📺");
  const [fEvery, setFEvery] = useState(1);
  const [fStart, setFStart] = useState(thisMonth);
  const bills = state.recurringBills || [];
  const log = state.recurringLog || {};
  const logKey = (id) => `${id}-${thisYear}-${thisMonth}`;
  const isPaid = (id) => !!log[logKey(id)];
  const activeBills = bills.filter(b => b.active !== false);
  const dueNow = (b) => isDueInMonth(b, thisMonth);
  const dueBills = activeBills.filter(dueNow);
  const totalDue = dueBills.reduce((s,b) => s+b.amount, 0);
  const totalPaid = dueBills.filter(b => isPaid(b.id)).reduce((s,b) => s+paidAmount(log, b, logKey(b.id)), 0);
  const monthlyAvg = activeBills.reduce((s,b) => s + b.amount / billEvery(b), 0);
  const openAdd = () => { setFName(""); setFAmount(""); setFCat("subscriptions"); setFDue(1); setFIcon("📺"); setFEvery(1); setFStart(thisMonth); setEditBill(null); setShowAdd(true); };
  const openEdit = (b) => { setFName(b.name); setFAmount(String(b.amount)); setFCat(b.category); setFDue(b.dueDay); setFIcon(b.icon||"📺"); setFEvery(billEvery(b)); setFStart(b.startMonth ?? thisMonth); setEditBill(b.id); setShowAdd(true); };
  const saveBill = () => {
    if (!fName || !fAmount || isNaN(+fAmount)) return;
    setState(s => {
      const existing = s.recurringBills || [];
      if (editBill) return { ...s, recurringBills: existing.map(b => b.id===editBill ? { ...b, name: fName, amount: +fAmount, category: fCat, dueDay: +fDue, icon: fIcon, every: +fEvery, startMonth: +fStart } : b) };
      return { ...s, recurringBills: [...existing, { id: Date.now(), name: fName, amount: +fAmount, category: fCat, dueDay: +fDue, icon: fIcon, every: +fEvery, startMonth: +fStart, active: true }] };
    });
    setShowAdd(false);
  };
  const togglePaid = (bill) => {
    const key = logKey(bill.id);
    setState(s => {
      const l = { ...(s.recurringLog||{}) };
      if (l[key]) { const amt = paidAmount(l, bill, key); delete l[key]; return { ...s, recurringLog: l, ccBalance: Math.max(0, s.ccBalance - amt) }; }
      l[key] = bill.amount;
      return { ...s, recurringLog: l, ccBalance: s.ccBalance + bill.amount };
    });
  };
  const daysUntilDue = (dueDay) => dueDay >= today ? dueDay - today : Math.ceil((new Date(thisYear, thisMonth+1, dueDay) - now) / 86400000);
  // Next charge date for a bill (this month if due and not past, otherwise the next month in its cycle)
  const nextCharge = (b) => {
    for (let i = 0; i <= 12; i++) {
      const m = (thisMonth + i) % 12, y = thisYear + Math.floor((thisMonth + i) / 12);
      if (isDueInMonth(b, m) && (i > 0 || b.dueDay >= today)) return new Date(y, m, b.dueDay);
    }
    return new Date(thisYear, thisMonth, b.dueDay);
  };
  const sorted = [...activeBills].sort((a,b) => { const ad=dueNow(a),bd=dueNow(b); if(ad!==bd) return ad?-1:1; const ap=isPaid(a.id),bp=isPaid(b.id); if(ap!==bp) return ap?1:-1; return a.dueDay-b.dueDay; });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="RECURRING BILLS" color="#FF922B" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {[{ label: "Due This Month", value: totalDue, color: "#FF922B" }, { label: "Paid", value: totalPaid, color: "#00C9A7" }, { label: "Still Owed", value: totalDue-totalPaid, color: totalDue-totalPaid > 0.005 ? "#FF6B6B" : "#475569" }].map(c => (
          <Card key={c.label} style={{ textAlign: "center", padding: "12px 8px" }}>
            <div style={{ color: c.color, fontSize: 18, fontWeight: 800, fontFamily: "monospace" }}>{fmt(c.value)}</div>
            <div style={{ color: "#64748B", fontSize: 9, fontWeight: 700, letterSpacing: 1, marginTop: 3 }}>{c.label.toUpperCase()}</div>
          </Card>
        ))}
      </div>
      {activeBills.length > 0 && (
        <Card style={{ padding: "12px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ color: "#CBD5E1", fontSize: 12, fontWeight: 600 }}>{dueBills.filter(b=>isPaid(b.id)).length} of {dueBills.length} paid for {MONTHS[thisMonth]}</span>
            <span style={{ color: "#00C9A7", fontSize: 12, fontWeight: 700 }}>{Math.round((totalPaid/(totalDue||1))*100)}%</span>
          </div>
          <div style={{ background: "#0F1320", borderRadius: 99, height: 8, overflow: "hidden" }}>
            <div style={{ width: `${Math.min((totalPaid/(totalDue||1))*100,100)}%`, height: "100%", background: "#00C9A7", borderRadius: 99 }} />
          </div>
        </Card>
      )}
      {activeBills.length > 0 && (
        <Card style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>Monthly average (6-month & yearly bills spread out)</span>
          <span style={{ color: "#FF922B", fontWeight: 800, fontFamily: "monospace", fontSize: 15 }}>{fmtFull(monthlyAvg)}</span>
        </Card>
      )}
      <button onClick={openAdd} style={{ background: "#FF922B22", border: "1px solid #FF922B44", color: "#FF922B", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>+ Add Recurring Bill</button>
      {sorted.length === 0 && <Card style={{ textAlign: "center", padding: 32 }}><div style={{ fontSize: 32, marginBottom: 8 }}>🔁</div><div style={{ color: "#64748B", fontSize: 14 }}>No recurring bills yet.</div></Card>}
      {sorted.map(bill => {
        const paid = isPaid(bill.id);
        const due = dueNow(bill);
        const every = billEvery(bill);
        const next = nextCharge(bill);
        const days = due ? daysUntilDue(bill.dueDay) : Math.ceil((next - now) / 86400000);
        const urgent = due && !paid && days <= 3;
        const cat = EXPENSE_CATS.find(c => c.id === bill.category);
        return (
          <Card key={bill.id} style={{ borderColor: paid ? "#00C9A722" : urgent ? "#FF6B6B44" : "#2D3548", opacity: paid || !due ? 0.75 : 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 24, flexShrink: 0 }}>{bill.icon||"📋"}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: paid ? "#64748B" : "#F1F5F9", fontSize: 14, fontWeight: 600, textDecoration: paid ? "line-through" : "none" }}>{bill.name}</span>
                  {urgent && <span style={{ background: "#FF6B6B22", border: "1px solid #FF6B6B44", color: "#FF6B6B", fontSize: 9, fontWeight: 700, borderRadius: 4, padding: "1px 5px" }}>DUE SOON</span>}
                </div>
                <div style={{ color: "#64748B", fontSize: 11, marginTop: 2 }}>{cat?.label} - {due ? `Due in ${days}d` : `Next charge ${MONTHS[next.getMonth()]} ${next.getDate()}`}</div>
                {every > 1 && <div style={{ color: "#64748B", fontSize: 11, marginTop: 2 }}>{FREQS.find(f => f.every === every)?.label} - {fmtFull(bill.amount / every)}/mo</div>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                <span style={{ color: paid || !due ? "#64748B" : "#FF922B", fontWeight: 800, fontFamily: "monospace", fontSize: 16 }}>{fmtFull(bill.amount)}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => openEdit(bill)} style={{ background: "transparent", border: "1px solid #2D3548", color: "#64748B", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 11 }}>Edit</button>
                  <button onClick={() => setState(s => ({ ...s, recurringBills: (s.recurringBills||[]).filter(b => b.id !== bill.id) }))} style={{ background: "transparent", border: "1px solid #2D3548", color: "#EF4444", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 11 }}>Del</button>
                  {due && <button onClick={() => togglePaid(bill)} style={{ background: paid ? "#00C9A722" : "#FF922B22", border: `1px solid ${paid ? "#00C9A744" : "#FF922B44"}`, color: paid ? "#00C9A7" : "#FF922B", borderRadius: 6, padding: "3px 10px", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{paid ? "Paid" : "Mark Paid"}</button>}
                </div>
              </div>
            </div>
          </Card>
        );
      })}
      {showAdd && (
        <Modal title={editBill ? "Edit Bill" : "Add Recurring Bill"} icon={fIcon} onClose={() => setShowAdd(false)}>
          <Label>ICON</Label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
            {BILL_ICONS.map(ic => <button key={ic} onClick={() => setFIcon(ic)} style={{ background: fIcon===ic ? "#FF922B33" : "#0F1320", border: `1px solid ${fIcon===ic ? "#FF922B" : "#2D3548"}`, borderRadius: 6, padding: "4px 7px", cursor: "pointer", fontSize: 16 }}>{ic}</button>)}
          </div>
          <Label>BILL NAME</Label>
          <input autoFocus type="text" placeholder="e.g. Netflix, Xfinity..." value={fName} onChange={e => setFName(e.target.value)} style={iStyle()} />
          <Label>HOW OFTEN</Label>
          <select value={fEvery} onChange={e => setFEvery(+e.target.value)} style={iStyle()}>
            {FREQS.map(f => <option key={f.every} value={f.every}>{f.label}</option>)}
          </select>
          {fEvery > 1 && <>
            <Label>MONTH OF A CHARGE</Label>
            <select value={fStart} onChange={e => setFStart(+e.target.value)} style={iStyle()}>
              {MONTHS.map((mo, i) => <option key={mo} value={i}>{mo}</option>)}
            </select>
          </>}
          <Label>{fEvery > 1 ? "AMOUNT PER CHARGE ($)" : "MONTHLY AMOUNT ($)"}</Label>
          <input type="number" placeholder="0.00" step="0.01" value={fAmount} onChange={e => setFAmount(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>CATEGORY</Label>
          <select value={fCat} onChange={e => setFCat(e.target.value)} style={iStyle()}>
            {EXPENSE_CATS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <Label>DUE DAY OF MONTH</Label>
          <input type="number" min="1" max="28" value={fDue} onChange={e => setFDue(+e.target.value)} style={iStyle()} />
          <SaveBtn color="#FF922B" label={editBill ? "Save Changes" : "Add Bill"} onClick={saveBill} />
        </Modal>
      )}
    </div>
  );
}

function K401Tab({ state, setState }) {
  const year = new Date().getFullYear();
  const [showAdd, setShowAdd] = useState(false);
  const [showBalEdit, setShowBalEdit] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [period, setPeriod] = useState("1");
  const [month, setMonth] = useState(new Date().getMonth());
  const [newBal, setNewBal] = useState("");
  const entries = state.k401Entries.slice().reverse();
  const ytdTotal = state.k401Entries.filter(e => e.year === year).reduce((s,e) => s+e.amount, 0);
  const IRS_LIMIT = 23500;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="401(k) CONTRIBUTIONS" color="#845EF7" />
      <Card style={{ borderColor: "#845EF733" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>ACCOUNT BALANCE</div>
            <div style={{ color: "#845EF7", fontSize: 30, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.k401AccountBalance || 0)}</div>
            <div style={{ color: "#64748B", fontSize: 11, marginTop: 4 }}>Update when you check your 401(k) statement</div>
          </div>
          <button onClick={() => { setNewBal(state.k401AccountBalance || 0); setShowBalEdit(true); }} style={{ background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Update</button>
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>YTD CONTRIBUTED</div><div style={{ color: "#845EF7", fontSize: 22, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(ytdTotal)}</div></Card>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>IRS LIMIT {year}</div><div style={{ color: "#00C9A7", fontSize: 22, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmt(IRS_LIMIT)}</div></Card>
      </div>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ color: "#CBD5E1", fontSize: 13, fontWeight: 600 }}>Annual Progress</span>
          <span style={{ color: "#845EF7", fontSize: 13, fontWeight: 700 }}>{Math.round((ytdTotal/IRS_LIMIT)*100)}%</span>
        </div>
        <div style={{ background: "#0F1320", borderRadius: 99, height: 10, overflow: "hidden" }}>
          <div style={{ width: `${Math.min((ytdTotal/IRS_LIMIT)*100,100)}%`, height: "100%", background: "#845EF7", borderRadius: 99 }} />
        </div>
        <div style={{ color: "#64748B", fontSize: 11, marginTop: 6 }}>{fmtFull(IRS_LIMIT - ytdTotal)} remaining to max out</div>
      </Card>
      <Card style={{ background: "#0F1320", borderColor: "#845EF733" }}>
        <div style={{ color: "#845EF7", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Why does my amount vary?</div>
        <div style={{ color: "#64748B", fontSize: 12, lineHeight: 1.5 }}>Your 401(k) is set as a percentage of gross pay. Small fluctuations in hours or bonuses shift the dollar amount each period.</div>
      </Card>
      <button onClick={() => { setMonth(new Date().getMonth()); setAmount(""); setNote(""); setPeriod("1"); setShowAdd(true); }} style={{ background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>+ Log Pay Period Contribution</button>
      {entries.length > 0 && (
        <Card>
          <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>CONTRIBUTION LOG</div>
          {entries.map(e => (
            <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #2D3548" }}>
              <div>
                <div style={{ color: "#CBD5E1", fontSize: 13 }}>{MONTHS[e.month]} {e.year} - Period {e.payPeriod}</div>
                {e.note && <div style={{ color: "#64748B", fontSize: 11 }}>{e.note}</div>}
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ color: "#845EF7", fontWeight: 700, fontFamily: "monospace" }}>{fmtFull(e.amount)}</span>
                <button onClick={() => setState(s => ({ ...s, k401Entries: s.k401Entries.filter(x => x.id !== e.id) }))} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 14 }}>x</button>
              </div>
            </div>
          ))}
        </Card>
      )}
      {showBalEdit && (
        <Modal title="Update 401(k) Balance" icon="🏦" onClose={() => setShowBalEdit(false)}>
          <Label>CURRENT ACCOUNT BALANCE ($)</Label>
          <input autoFocus type="number" placeholder="0" value={newBal} onChange={e => setNewBal(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <div style={{ color: "#64748B", fontSize: 12, marginTop: 8 }}>Enter the balance from your 401(k) statement</div>
          <SaveBtn color="#845EF7" label="Save Balance" onClick={() => { setState(s => ({ ...s, k401AccountBalance: +newBal })); setShowBalEdit(false); }} />
        </Modal>
      )}
      {showAdd && (
        <Modal title="Log 401(k) Contribution" icon="🏦" onClose={() => setShowAdd(false)}>
          <Label>MONTH</Label>
          <select value={month} onChange={e => setMonth(+e.target.value)} style={iStyle()}>
            {MONTHS.map((m,i) => <option key={i} value={i}>{m} {year}</option>)}
          </select>
          <Label>PAY PERIOD #</Label>
          <input type="number" min="1" max="26" value={period} onChange={e => setPeriod(e.target.value)} style={iStyle()} />
          <Label>AMOUNT WITHHELD ($)</Label>
          <input autoFocus type="number" placeholder="~500" value={amount} onChange={e => setAmount(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>NOTE (optional)</Label>
          <input type="text" placeholder="e.g. 511.23 this period" value={note} onChange={e => setNote(e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Save Contribution" onClick={() => {
            if (!amount || isNaN(+amount)) return;
            setState(s => ({ ...s, k401Entries: [...s.k401Entries, { id: Date.now(), month: +month, year, payPeriod: period, amount: +amount, note }] }));
            setShowAdd(false);
          }} />
        </Modal>
      )}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(load);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    try { localStorage.setItem("fin_v3", JSON.stringify(state)); } catch {}
  }, [state]);

  const tabs = [
    <Dashboard state={state} setState={setState} />,
    <CheckingTab state={state} setState={setState} />,
    <CreditCardTab state={state} setState={setState} />,
    <IncomeTab state={state} setState={setState} />,
    <ExpensesTab state={state} setState={setState} />,
    <RecurringTab state={state} setState={setState} />,
    <K401Tab state={state} setState={setState} />,
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0A0E1A", fontFamily: "system-ui, sans-serif", color: "#F1F5F9" }}>
      <style>{`* { box-sizing: border-box; } select option { background: #1A1F2E; }`}</style>
      <div style={{ background: "#0F1320", borderBottom: "1px solid #2D3548", padding: "14px 16px 0", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 22 }}>💵</span>
            <div>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Money Dashboard</h1>
              <div style={{ color: "#475569", fontSize: 11 }}>Income - Expenses - Accounts - 401(k)</div>
            </div>
          </div>
          <div style={{ display: "flex", overflowX: "auto", paddingBottom: 1 }}>
            {TABS.map((t, i) => (
              <button key={i} onClick={() => setTab(i)} style={{ background: "transparent", borderBottom: tab===i ? "2px solid #00C9A7" : "2px solid transparent", borderTop: "none", borderLeft: "none", borderRight: "none", color: tab===i ? "#00C9A7" : "#64748B", padding: "8px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
                {TAB_ICONS[i]} {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "20px 14px 80px" }}>
        {tabs[tab]}
      </div>
    </div>
  );
}

  { id: "sidehustle", label: "Side Hustle", icon: "⚡", color: "#845EF7" },
  { id: "ebay",       label: "eBay Sales",  icon: "📦", color: "#339AF0" },
  { id: "poker",      label: "Poker",       icon: "♠️", color: "#FF6B6B" },
];

const EXPENSE_CATS = [
  { id: "housing",       label: "Housing / Rent",   icon: "🏠", color: "#FF922B" },
  { id: "utilities",     label: "Utilities",        icon: "💡", color: "#FCC419" },
  { id: "food",          label: "Food / Groceries", icon: "🛒", color: "#20C997" },
  { id: "transport",     label: "Transportation",   icon: "🚗", color: "#74C0FC" },
  { id: "insurance",     label: "Insurance",        icon: "🛡️", color: "#DA77F2" },
  { id: "subscriptions", label: "Yearly / Other",   icon: "📅", color: "#FF6B6B" },
  { id: "other",         label: "Other Bills",      icon: "📋", color: "#94A3B8" },
];

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TABS = ["Dashboard","Checking","Credit Card","Income","Expenses","Recurring","401(k)"];
const TAB_ICONS = ["📊","🏦","💳","💵","📋","🔁","🏦"];
const BILL_ICONS = ["📺","📡","🌐","💧","⚡","🔥","🏠","📱","🎵","🎮","🚗","🛡️","💊","🐾","📰","☁️","🏋️","💳"];

const INIT = {
  incomeEntries: [],
  expenseEntries: [],
  k401Entries: [],
  recurringBills: [],
  recurringLog: {},
  ccStatementDay: 15,
  ccLimit: 5000,
  ccCashbackRate: 3,
  checkingBalance: 0,
  checking2Balance: 0,
  ccBalance: 0,
  k401AccountBalance: 0,
  payments: [],
};

const fmt = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(n || 0));
const fmtFull = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n || 0);

const FREQS = [
  { every: 1,  label: "Monthly" },
  { every: 3,  label: "Every 3 months" },
  { every: 6,  label: "Every 6 months" },
  { every: 12, label: "Yearly" },
];
const billEvery = (b) => b.every || 1;
const isDueInMonth = (b, m) => billEvery(b) === 1 || (((m - (b.startMonth || 0)) % billEvery(b)) + 12) % 12 === 0;
const paidAmount = (log, b, key) => typeof log[key] === "number" ? log[key] : b.amount;
// Recurring bills marked paid this month (counted in Dashboard "Bills Out")
const recurringPaidThisMonth = (state, m, y) => (state.recurringBills || []).reduce((sum, b) => {
  const key = `${b.id}-${y}-${m}`;
  const log = state.recurringLog || {};
  return log[key] ? sum + paidAmount(log, b, key) : sum;
}, 0);

function load() {
  try { return { ...INIT, ...JSON.parse(localStorage.getItem("fin_v3") || "{}") }; }
  catch { return INIT; }
}

function Card({ children, style = {} }) {
  return <div style={{ background: "#1A1F2E", border: "1px solid #2D3548", borderRadius: 12, padding: "16px 18px", ...style }}>{children}</div>;
}

function SectionHead({ label, color = "#00C9A7" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
      <div style={{ width: 3, height: 20, background: color, borderRadius: 2 }} />
      <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color, letterSpacing: 1 }}>{label}</h2>
    </div>
  );
}

function Pill({ active, color = "#00C9A7", onClick, children }) {
  return (
    <button onClick={onClick} style={{
      background: active ? color : "#1A1F2E", border: `1px solid ${active ? color : "#2D3548"}`,
      color: active ? "#0A0E1A" : "#94A3B8", borderRadius: 20, padding: "5px 13px",
      cursor: "pointer", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap"
    }}>{children}</button>
  );
}

function Label({ children }) {
  return <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 5, marginTop: 14 }}>{children}</div>;
}

function iStyle(extra = {}) {
  return { width: "100%", background: "#0F1320", border: "1px solid #2D3548", color: "#F1F5F9", borderRadius: 8, padding: "9px 12px", fontSize: 14, outline: "none", boxSizing: "border-box", ...extra };
}

function Modal({ title, icon, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, backdropFilter: "blur(4px)", padding: 16 }}>
      <div style={{ background: "#1A1F2E", border: "1px solid #2D3548", borderRadius: 16, padding: 28, width: "100%", maxWidth: 380, boxShadow: "0 24px 60px rgba(0,0,0,0.6)" }}>
        <div style={{ fontSize: 24, marginBottom: 2 }}>{icon}</div>
        <h3 style={{ color: "#F1F5F9", margin: "0 0 20px", fontSize: 18 }}>{title}</h3>
        {children}
        <button onClick={onClose} style={{ marginTop: 12, width: "100%", background: "transparent", border: "1px solid #2D3548", color: "#64748B", borderRadius: 8, padding: 10, cursor: "pointer", fontSize: 13 }}>Cancel</button>
      </div>
    </div>
  );
}

function SaveBtn({ color, label, onClick }) {
  return <button onClick={onClick} style={{ marginTop: 16, width: "100%", background: color, border: "none", color: "#fff", borderRadius: 8, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>{label}</button>;
}

function Dashboard({ state }) {
  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear(), today = now.getDate();
  const inc = state.incomeEntries.filter(e => e.month === m && e.year === y).reduce((s,e) => s+e.amount, 0);
  const exp = state.expenseEntries.filter(e => e.month === m && e.year === y).reduce((s,e) => s+e.amount, 0) + recurringPaidThisMonth(state, m, y);
  const k = state.k401Entries.filter(e => e.month === m && e.year === y).reduce((s,e) => s+e.amount, 0);
  const net = inc - exp - k;
  const util = state.ccLimit > 0 ? Math.round((state.ccBalance / state.ccLimit) * 100) : 0;
  const utilColor = util <= 10 ? "#00C9A7" : util <= 29 ? "#FCC419" : "#FF6B6B";
  const closeDay = state.ccStatementDay;
  const daysUntil = closeDay >= today ? closeDay - today : Math.ceil((new Date(y, m+1, closeDay) - now) / 86400000);
  const totalCashback = state.expenseEntries.reduce((s,e) => s+e.amount, 0) * (state.ccCashbackRate / 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label={`${MONTHS[m]} ${y} SNAPSHOT`} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {[
          { label: "Income In",  value: inc, color: "#00C9A7", icon: "↑" },
          { label: "Bills Out",  value: exp, color: "#FF6B6B", icon: "↓" },
          { label: "401(k) Out", value: k,   color: "#845EF7", icon: "🏦" },
          { label: "Net Cash",   value: net, color: net >= 0 ? "#00C9A7" : "#FF6B6B", icon: net >= 0 ? "✓" : "!" },
        ].map(c => (
          <Card key={c.label} style={{ textAlign: "center", padding: "14px 10px" }}>
            <div style={{ fontSize: 18 }}>{c.icon}</div>
            <div style={{ color: c.color, fontSize: 20, fontWeight: 800, fontFamily: "monospace", margin: "4px 0" }}>{fmt(c.value)}</div>
            <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>{c.label.toUpperCase()}</div>
          </Card>
        ))}
      </div>
      <SectionHead label="ACCOUNTS" color="#339AF0" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Card style={{ borderColor: "#339AF033" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>PRIMARY CHECKING</div>
          <div style={{ color: "#339AF0", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.checkingBalance)}</div>
        </Card>
        <Card style={{ borderColor: "#20C99733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>COMM. CHOICE CU</div>
          <div style={{ color: "#20C997", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.checking2Balance || 0)}</div>
        </Card>
        <Card style={{ borderColor: "#845EF733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>PAYPAL CC</div>
          <div style={{ color: "#845EF7", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.ccBalance)}</div>
          <div style={{ color: utilColor, fontSize: 10, marginTop: 4 }}>{util}% utilized</div>
        </Card>
        <Card style={{ borderColor: "#845EF733" }}>
          <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>401(k) BALANCE</div>
          <div style={{ color: "#845EF7", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.k401AccountBalance || 0)}</div>
        </Card>
      </div>
      <Card style={{ borderColor: daysUntil <= 5 ? "#FF6B6B55" : "#2D3548" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#F1F5F9", fontSize: 13, fontWeight: 600 }}>📅 Statement closes the {closeDay}{closeDay===1?"st":closeDay===2?"nd":closeDay===3?"rd":"th"}</div>
            <div style={{ color: daysUntil <= 5 ? "#FF6B6B" : "#64748B", fontSize: 12, marginTop: 3 }}>{Math.ceil(daysUntil)} days away — pay before this date</div>
          </div>
          <div style={{ background: "#0F1320", border: "1px solid #2D3548", borderRadius: 8, padding: "6px 12px", color: daysUntil <= 5 ? "#FF6B6B" : "#64748B", fontSize: 18, fontWeight: 800 }}>{Math.ceil(daysUntil)}d</div>
        </div>
        <div style={{ marginTop: 10, background: "#0F1320", borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ color: "#64748B", fontSize: 11 }}>Pay down to under <span style={{ color: "#00C9A7", fontWeight: 700 }}>{fmt(state.ccLimit * 0.1)}</span> before closing date to stay under 10%</div>
        </div>
      </Card>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>TOTAL CASHBACK EARNED</div>
            <div style={{ color: "#FCC419", fontSize: 24, fontWeight: 800, fontFamily: "monospace", marginTop: 2 }}>{fmtFull(totalCashback)}</div>
            <div style={{ color: "#64748B", fontSize: 11, marginTop: 4 }}>at {state.ccCashbackRate}% on tracked expenses</div>
          </div>
          <div style={{ fontSize: 28 }}>💰</div>
        </div>
      </Card>
    </div>
  );
}

function CheckingTab({ state, setState }) {
  const [showEdit, setShowEdit] = useState(false);
  const [showEdit2, setShowEdit2] = useState(false);
  const [bal, setBal] = useState("");
  const [bal2, setBal2] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [payAmt, setPayAmt] = useState("");
  const [payNote, setPayNote] = useState("");
  const recentPayments = (state.payments || []).filter(p => p.from === "checking").slice(-10).reverse();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="CHECKING ACCOUNTS" color="#339AF0" />
      <Card style={{ borderColor: "#339AF033" }}>
        <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>PRIMARY CHECKING</div>
        <div style={{ color: "#339AF0", fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "6px 0" }}>{fmtFull(state.checkingBalance)}</div>
        <button onClick={() => { setBal(state.checkingBalance); setShowEdit(true); }} style={{ background: "#339AF022", border: "1px solid #339AF044", color: "#339AF0", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Update Balance</button>
      </Card>
      <Card style={{ borderColor: "#20C99733" }}>
        <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>COMMUNITY CHOICE CU</div>
        <div style={{ color: "#20C997", fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "6px 0" }}>{fmtFull(state.checking2Balance || 0)}</div>
        <button onClick={() => { setBal2(state.checking2Balance || 0); setShowEdit2(true); }} style={{ background: "#20C99722", border: "1px solid #20C99744", color: "#20C997", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Update Balance</button>
      </Card>
      <button onClick={() => setShowPayment(true)} style={{ background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>💳 Record CC Payment (Checking → PayPal CC)</button>
      {recentPayments.length > 0 && (
        <Card>
          <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>RECENT PAYMENTS</div>
          {recentPayments.map(p => (
            <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid #2D3548" }}>
              <div><div style={{ color: "#CBD5E1", fontSize: 13 }}>{p.note || "CC Payment"}</div><div style={{ color: "#64748B", fontSize: 11 }}>{p.date}</div></div>
              <div style={{ color: "#FF6B6B", fontWeight: 700, fontFamily: "monospace" }}>-{fmt(p.amount)}</div>
            </div>
          ))}
        </Card>
      )}
      {showEdit && (
        <Modal title="Update Primary Checking" icon="🏦" onClose={() => setShowEdit(false)}>
          <Label>BALANCE ($)</Label>
          <input autoFocus type="number" value={bal} onChange={e => setBal(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <SaveBtn color="#339AF0" label="Save" onClick={() => { setState(s => ({ ...s, checkingBalance: +bal })); setShowEdit(false); }} />
        </Modal>
      )}
      {showEdit2 && (
        <Modal title="Update Community Choice CU" icon="🏦" onClose={() => setShowEdit2(false)}>
          <Label>BALANCE ($)</Label>
          <input autoFocus type="number" value={bal2} onChange={e => setBal2(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <SaveBtn color="#20C997" label="Save" onClick={() => { setState(s => ({ ...s, checking2Balance: +bal2 })); setShowEdit2(false); }} />
        </Modal>
      )}
      {showPayment && (
        <Modal title="Pay Credit Card" icon="💳" onClose={() => setShowPayment(false)}>
          <Label>PAYMENT AMOUNT ($)</Label>
          <input autoFocus type="number" placeholder="0" value={payAmt} onChange={e => setPayAmt(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>NOTE (optional)</Label>
          <input type="text" placeholder="e.g. autopay..." value={payNote} onChange={e => setPayNote(e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Record Payment" onClick={() => {
            if (!payAmt || isNaN(+payAmt)) return;
            const amt = +payAmt;
            setState(s => ({ ...s, checkingBalance: s.checkingBalance - amt, ccBalance: Math.max(0, s.ccBalance - amt), payments: [...(s.payments||[]), { id: Date.now(), amount: amt, from: "checking", to: "paypal_cc", note: payNote || "CC Payment", date: new Date().toLocaleDateString() }] }));
            setShowPayment(false); setPayAmt(""); setPayNote("");
          }} />
        </Modal>
      )}
    </div>
  );
}

function CreditCardTab({ state, setState }) {
  const [showSettings, setShowSettings] = useState(false);
  const [showCharge, setShowCharge] = useState(false);
  const [closeDay, setCloseDay] = useState(state.ccStatementDay);
  const [limit, setLimit] = useState(state.ccLimit);
  const [rate, setRate] = useState(state.ccCashbackRate);
  const [chargeAmt, setChargeAmt] = useState("");
  const [chargeNote, setChargeNote] = useState("");
  const util = state.ccLimit > 0 ? (state.ccBalance / state.ccLimit) * 100 : 0;
  const utilColor = util <= 10 ? "#00C9A7" : util <= 29 ? "#FCC419" : "#FF6B6B";
  const totalCashback = state.expenseEntries.reduce((s,e) => s+e.amount, 0) * (state.ccCashbackRate / 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="PAYPAL CREDIT CARD" color="#845EF7" />
      <Card style={{ borderColor: "#845EF733" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>CURRENT BALANCE</div>
            <div style={{ color: "#845EF7", fontSize: 32, fontWeight: 800, fontFamily: "monospace", margin: "4px 0" }}>{fmtFull(state.ccBalance)}</div>
            <div style={{ color: "#64748B", fontSize: 12 }}>of {fmt(state.ccLimit)} limit</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: utilColor, fontSize: 28, fontWeight: 800 }}>{Math.round(util)}%</div>
            <div style={{ color: "#64748B", fontSize: 11 }}>utilized</div>
          </div>
        </div>
        <div style={{ marginTop: 12, background: "#0F1320", borderRadius: 99, height: 8, overflow: "hidden" }}>
          <div style={{ width: `${Math.min(util,100)}%`, height: "100%", background: utilColor, borderRadius: 99 }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ color: "#00C9A7", fontSize: 10 }}>0% ideal</span>
          <span style={{ color: "#FCC419", fontSize: 10 }}>10% good</span>
          <span style={{ color: "#FF6B6B", fontSize: 10 }}>30% high</span>
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>CASHBACK RATE</div><div style={{ color: "#FCC419", fontSize: 26, fontWeight: 800, marginTop: 4 }}>{state.ccCashbackRate}%</div></Card>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>TOTAL EARNED</div><div style={{ color: "#FCC419", fontSize: 20, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(totalCashback)}</div></Card>
      </div>
      <Card><div style={{ color: "#F1F5F9", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>📅 Statement Closes: Day {state.ccStatementDay} of each month</div><div style={{ color: "#64748B", fontSize: 12 }}>Pay before this date to minimize reported utilization.</div></Card>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={() => setShowCharge(true)} style={{ flex: 2, background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>+ Log a Charge</button>
        <button onClick={() => { setCloseDay(state.ccStatementDay); setLimit(state.ccLimit); setRate(state.ccCashbackRate); setShowSettings(true); }} style={{ flex: 1, background: "transparent", border: "1px solid #2D3548", color: "#64748B", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 13 }}>⚙️ Settings</button>
      </div>
      {showCharge && (
        <Modal title="Log CC Charge" icon="💳" onClose={() => setShowCharge(false)}>
          <Label>AMOUNT ($)</Label>
          <input autoFocus type="number" placeholder="0" value={chargeAmt} onChange={e => setChargeAmt(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>DESCRIPTION</Label>
          <input type="text" placeholder="e.g. Xfinity, groceries..." value={chargeNote} onChange={e => setChargeNote(e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Record Charge" onClick={() => {
            if (!chargeAmt || isNaN(+chargeAmt)) return;
            setState(s => ({ ...s, ccBalance: s.ccBalance + +chargeAmt, payments: [...(s.payments||[]), { id: Date.now(), amount: +chargeAmt, from: "expense", to: "paypal_cc", note: chargeNote || "CC Charge", date: new Date().toLocaleDateString() }] }));
            setShowCharge(false); setChargeAmt(""); setChargeNote("");
          }} />
        </Modal>
      )}
      {showSettings && (
        <Modal title="Card Settings" icon="⚙️" onClose={() => setShowSettings(false)}>
          <Label>STATEMENT CLOSING DAY (1-28)</Label>
          <input type="number" min="1" max="28" value={closeDay} onChange={e => setCloseDay(+e.target.value)} style={iStyle()} />
          <Label>CREDIT LIMIT ($)</Label>
          <input type="number" value={limit} onChange={e => setLimit(+e.target.value)} style={iStyle()} />
          <Label>CASHBACK RATE (%)</Label>
          <input type="number" step="0.5" value={rate} onChange={e => setRate(+e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Save Settings" onClick={() => { setState(s => ({ ...s, ccStatementDay: closeDay, ccLimit: limit, ccCashbackRate: rate })); setShowSettings(false); }} />
        </Modal>
      )}
    </div>
  );
}

function IncomeTab({ state, setState }) {
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [month, setMonth] = useState(new Date().getMonth());
  const year = new Date().getFullYear();
  const [filterM, setFilterM] = useState("all");
  const filtered = filterM === "all" ? state.incomeEntries : state.incomeEntries.filter(e => e.month === +filterM && e.year === year);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="INCOME" color="#00C9A7" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Pill active={filterM === "all"} onClick={() => setFilterM("all")}>All</Pill>
        {MONTHS.map((m,i) => <Pill key={i} active={filterM===i} onClick={() => setFilterM(i)}>{m}</Pill>)}
      </div>
      {INCOME_CATS.map(cat => {
        const entries = filtered.filter(e => e.category === cat.id);
        const total = entries.reduce((s,e) => s+e.amount, 0);
        return (
          <Card key={cat.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 20 }}>{cat.icon}</span>
                <div>
                  <div style={{ color: "#F1F5F9", fontSize: 14, fontWeight: 600 }}>{cat.label}</div>
                  <div style={{ color: cat.color, fontSize: 18, fontWeight: 800, fontFamily: "monospace" }}>{fmt(total)}</div>
                </div>
              </div>
              <button onClick={() => { setModal(cat.id); setMonth(new Date().getMonth()); setAmount(""); setNote(""); }} style={{ background: cat.color+"22", border: `1px solid ${cat.color}44`, color: cat.color, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>+ Add</button>
            </div>
            {entries.slice().reverse().map(e => (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #1A1F2E", marginTop: 4 }}>
                <span style={{ color: "#94A3B8", fontSize: 12 }}>{MONTHS[e.month]} {e.year}{e.note ? ` - ${e.note}` : ""}</span>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ color: cat.color, fontWeight: 700, fontFamily: "monospace", fontSize: 13 }}>{fmt(e.amount)}</span>
                  <button onClick={() => setState(s => ({ ...s, incomeEntries: s.incomeEntries.filter(x => x.id !== e.id), checkingBalance: s.checkingBalance - e.amount }))} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 14 }}>x</button>
                </div>
              </div>
            ))}
          </Card>
        );
      })}
      {modal && (() => {
        const cat = INCOME_CATS.find(c => c.id === modal);
        return (
          <Modal title={`Add ${cat.label} Income`} icon={cat.icon} onClose={() => setModal(null)}>
            <Label>MONTH</Label>
            <select value={month} onChange={e => setMonth(+e.target.value)} style={iStyle()}>
              {MONTHS.map((m,i) => <option key={i} value={i}>{m} {year}</option>)}
            </select>
            <Label>AMOUNT ($)</Label>
            <input autoFocus type="number" placeholder="0.00" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
            <Label>NOTE (optional)</Label>
            <input type="text" placeholder="e.g. Paycheck..." value={note} onChange={e => setNote(e.target.value)} style={iStyle()} />
            <SaveBtn color={cat.color} label="Save - Add to Checking" onClick={() => {
              if (!amount || isNaN(+amount)) return;
              setState(s => ({ ...s, incomeEntries: [...s.incomeEntries, { id: Date.now(), category: modal, type: "income", amount: +amount, note, month: +month, year }], checkingBalance: s.checkingBalance + +amount }));
              setModal(null);
            }} />
          </Modal>
        );
      })()}
    </div>
  );
}

function ExpensesTab({ state, setState }) {
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [month, setMonth] = useState(new Date().getMonth());
  const [payFrom, setPayFrom] = useState("cc");
  const year = new Date().getFullYear();
  const [filterM, setFilterM] = useState(new Date().getMonth());
  const filtered = state.expenseEntries.filter(e => e.month === filterM && e.year === year);
  const total = filtered.reduce((s,e) => s+e.amount, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="EXPENSES" color="#FF6B6B" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {MONTHS.map((m,i) => <Pill key={i} active={filterM===i} color="#FF6B6B" onClick={() => setFilterM(i)}>{m}</Pill>)}
      </div>
      <Card style={{ borderColor: "#FF6B6B33", padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#64748B", fontSize: 13 }}>{MONTHS[filterM]} total</span>
          <span style={{ color: "#FF6B6B", fontWeight: 800, fontFamily: "monospace" }}>{fmt(total)}</span>
        </div>
      </Card>
      {EXPENSE_CATS.map(cat => {
        const entries = filtered.filter(e => e.category === cat.id);
        const catTotal = entries.reduce((s,e) => s+e.amount, 0);
        const isRent = cat.id === "housing";
        return (
          <Card key={cat.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 20 }}>{cat.icon}</span>
                <div>
                  <div style={{ color: "#F1F5F9", fontSize: 14, fontWeight: 600 }}>{cat.label}</div>
                  <div style={{ color: catTotal > 0 ? cat.color : "#475569", fontSize: 16, fontWeight: 800, fontFamily: "monospace" }}>{fmt(catTotal)}</div>
                </div>
              </div>
              <button onClick={() => { setModal(cat.id); setMonth(filterM); setAmount(""); setNote(""); setPayFrom(isRent ? "checking" : "cc"); }} style={{ background: cat.color+"22", border: `1px solid ${cat.color}44`, color: cat.color, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>+ Add</button>
            </div>
            {entries.map(e => (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #1A1F2E", marginTop: 4 }}>
                <div>
                  <span style={{ color: "#64748B", fontSize: 12 }}>{e.note || "-"}</span>
                  <span style={{ color: "#475569", fontSize: 10, marginLeft: 6 }}>{e.payFrom === "cc" ? "CC" : e.payFrom === "checking2" ? "CCCU" : "Checking"}</span>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ color: cat.color, fontWeight: 700, fontFamily: "monospace", fontSize: 12 }}>{fmt(e.amount)}</span>
                  <button onClick={() => setState(s => {
                    const entry = s.expenseEntries.find(x => x.id === e.id);
                    const pf = entry?.payFrom || "cc";
                    return { ...s, expenseEntries: s.expenseEntries.filter(x => x.id !== e.id), ccBalance: pf === "cc" ? Math.max(0, s.ccBalance - e.amount) : s.ccBalance, checkingBalance: pf === "checking" ? s.checkingBalance + e.amount : s.checkingBalance, checking2Balance: pf === "checking2" ? (s.checking2Balance||0) + e.amount : s.checking2Balance };
                  })} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 14 }}>x</button>
                </div>
              </div>
            ))}
          </Card>
        );
      })}
      {modal && (() => {
        const cat = EXPENSE_CATS.find(c => c.id === modal);
        const isRent = modal === "housing";
        return (
          <Modal title={`Add ${cat.label}`} icon={cat.icon} onClose={() => setModal(null)}>
            <Label>MONTH</Label>
            <select value={month} onChange={e => setMonth(+e.target.value)} style={iStyle()}>
              {MONTHS.map((m,i) => <option key={i} value={i}>{m} {year}</option>)}
            </select>
            <Label>AMOUNT ($)</Label>
            <input autoFocus type="number" placeholder="0.00" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
            <Label>NOTE (optional)</Label>
            <input type="text" placeholder="e.g. Xfinity..." value={note} onChange={e => setNote(e.target.value)} style={iStyle()} />
            {isRent ? (
              <div style={{ marginTop: 14, background: "#0F1320", borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ color: "#339AF0", fontSize: 12, fontWeight: 600 }}>Paid from: Checking (rent only)</div>
              </div>
            ) : (
              <>
                <Label>PAY FROM</Label>
                <div style={{ display: "flex", gap: 8 }}>
                  {[{ val: "cc", label: "PayPal CC" }, { val: "checking", label: "Checking" }, { val: "checking2", label: "CCCU" }].map(opt => (
                    <button key={opt.val} onClick={() => setPayFrom(opt.val)} style={{ flex: 1, background: payFrom===opt.val ? cat.color+"33" : "#0F1320", border: `1px solid ${payFrom===opt.val ? cat.color : "#2D3548"}`, color: payFrom===opt.val ? cat.color : "#64748B", borderRadius: 8, padding: "8px 4px", cursor: "pointer", fontSize: 11, fontWeight: 600 }}>{opt.label}</button>
                  ))}
                </div>
              </>
            )}
            <SaveBtn color={cat.color} label={`Save - ${isRent ? "Deduct from Checking" : payFrom === "cc" ? "Add to CC Balance" : payFrom === "checking2" ? "Deduct from CCCU" : "Deduct from Checking"}`} onClick={() => {
              if (!amount || isNaN(+amount)) return;
              const amt = +amount;
              const pf = isRent ? "checking" : payFrom;
              setState(s => ({ ...s, expenseEntries: [...s.expenseEntries, { id: Date.now(), category: modal, type: "expense", amount: amt, note, month: +month, year, payFrom: pf }], ccBalance: pf === "cc" ? s.ccBalance + amt : s.ccBalance, checkingBalance: pf === "checking" ? s.checkingBalance - amt : s.checkingBalance, checking2Balance: pf === "checking2" ? (s.checking2Balance||0) - amt : s.checking2Balance }));
              setModal(null);
            }} />
          </Modal>
        );
      })()}
    </div>
  );
}

function RecurringTab({ state, setState }) {
  const now = new Date();
  const thisMonth = now.getMonth(), thisYear = now.getFullYear(), today = now.getDate();
  const [showAdd, setShowAdd] = useState(false);
  const [editBill, setEditBill] = useState(null);
  const [fName, setFName] = useState("");
  const [fAmount, setFAmount] = useState("");
  const [fCat, setFCat] = useState("subscriptions");
  const [fDue, setFDue] = useState(1);
  const [fIcon, setFIcon] = useState("📺");
  const [fEvery, setFEvery] = useState(1);
  const [fStart, setFStart] = useState(thisMonth);
  const bills = state.recurringBills || [];
  const log = state.recurringLog || {};
  const logKey = (id) => `${id}-${thisYear}-${thisMonth}`;
  const isPaid = (id) => !!log[logKey(id)];
  const activeBills = bills.filter(b => b.active !== false);
  const dueNow = (b) => isDueInMonth(b, thisMonth);
  const dueBills = activeBills.filter(dueNow);
  const totalDue = dueBills.reduce((s,b) => s+b.amount, 0);
  const totalPaid = dueBills.filter(b => isPaid(b.id)).reduce((s,b) => s+paidAmount(log, b, logKey(b.id)), 0);
  const monthlyAvg = activeBills.reduce((s,b) => s + b.amount / billEvery(b), 0);
  const openAdd = () => { setFName(""); setFAmount(""); setFCat("subscriptions"); setFDue(1); setFIcon("📺"); setFEvery(1); setFStart(thisMonth); setEditBill(null); setShowAdd(true); };
  const openEdit = (b) => { setFName(b.name); setFAmount(String(b.amount)); setFCat(b.category); setFDue(b.dueDay); setFIcon(b.icon||"📺"); setFEvery(billEvery(b)); setFStart(b.startMonth ?? thisMonth); setEditBill(b.id); setShowAdd(true); };
  const saveBill = () => {
    if (!fName || !fAmount || isNaN(+fAmount)) return;
    setState(s => {
      const existing = s.recurringBills || [];
      if (editBill) return { ...s, recurringBills: existing.map(b => b.id===editBill ? { ...b, name: fName, amount: +fAmount, category: fCat, dueDay: +fDue, icon: fIcon, every: +fEvery, startMonth: +fStart } : b) };
      return { ...s, recurringBills: [...existing, { id: Date.now(), name: fName, amount: +fAmount, category: fCat, dueDay: +fDue, icon: fIcon, every: +fEvery, startMonth: +fStart, active: true }] };
    });
    setShowAdd(false);
  };
  const togglePaid = (bill) => {
    const key = logKey(bill.id);
    setState(s => {
      const l = { ...(s.recurringLog||{}) };
      if (l[key]) { const amt = paidAmount(l, bill, key); delete l[key]; return { ...s, recurringLog: l, ccBalance: Math.max(0, s.ccBalance - amt) }; }
      l[key] = bill.amount;
      return { ...s, recurringLog: l, ccBalance: s.ccBalance + bill.amount };
    });
  };
  const daysUntilDue = (dueDay) => dueDay >= today ? dueDay - today : Math.ceil((new Date(thisYear, thisMonth+1, dueDay) - now) / 86400000);
  // Next charge date for a bill (this month if due and not past, otherwise the next month in its cycle)
  const nextCharge = (b) => {
    for (let i = 0; i <= 12; i++) {
      const m = (thisMonth + i) % 12, y = thisYear + Math.floor((thisMonth + i) / 12);
      if (isDueInMonth(b, m) && (i > 0 || b.dueDay >= today)) return new Date(y, m, b.dueDay);
    }
    return new Date(thisYear, thisMonth, b.dueDay);
  };
  const sorted = [...activeBills].sort((a,b) => { const ad=dueNow(a),bd=dueNow(b); if(ad!==bd) return ad?-1:1; const ap=isPaid(a.id),bp=isPaid(b.id); if(ap!==bp) return ap?1:-1; return a.dueDay-b.dueDay; });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="RECURRING BILLS" color="#FF922B" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {[{ label: "Due This Month", value: totalDue, color: "#FF922B" }, { label: "Paid", value: totalPaid, color: "#00C9A7" }, { label: "Still Owed", value: totalDue-totalPaid, color: totalDue-totalPaid > 0.005 ? "#FF6B6B" : "#475569" }].map(c => (
          <Card key={c.label} style={{ textAlign: "center", padding: "12px 8px" }}>
            <div style={{ color: c.color, fontSize: 18, fontWeight: 800, fontFamily: "monospace" }}>{fmt(c.value)}</div>
            <div style={{ color: "#64748B", fontSize: 9, fontWeight: 700, letterSpacing: 1, marginTop: 3 }}>{c.label.toUpperCase()}</div>
          </Card>
        ))}
      </div>
      {activeBills.length > 0 && (
        <Card style={{ padding: "12px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ color: "#CBD5E1", fontSize: 12, fontWeight: 600 }}>{dueBills.filter(b=>isPaid(b.id)).length} of {dueBills.length} paid for {MONTHS[thisMonth]}</span>
            <span style={{ color: "#00C9A7", fontSize: 12, fontWeight: 700 }}>{Math.round((totalPaid/(totalDue||1))*100)}%</span>
          </div>
          <div style={{ background: "#0F1320", borderRadius: 99, height: 8, overflow: "hidden" }}>
            <div style={{ width: `${Math.min((totalPaid/(totalDue||1))*100,100)}%`, height: "100%", background: "#00C9A7", borderRadius: 99 }} />
          </div>
        </Card>
      )}
      {activeBills.length > 0 && (
        <Card style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "#64748B", fontSize: 12, fontWeight: 600 }}>Monthly average (6-month & yearly bills spread out)</span>
          <span style={{ color: "#FF922B", fontWeight: 800, fontFamily: "monospace", fontSize: 15 }}>{fmtFull(monthlyAvg)}</span>
        </Card>
      )}
      <button onClick={openAdd} style={{ background: "#FF922B22", border: "1px solid #FF922B44", color: "#FF922B", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>+ Add Recurring Bill</button>
      {sorted.length === 0 && <Card style={{ textAlign: "center", padding: 32 }}><div style={{ fontSize: 32, marginBottom: 8 }}>🔁</div><div style={{ color: "#64748B", fontSize: 14 }}>No recurring bills yet.</div></Card>}
      {sorted.map(bill => {
        const paid = isPaid(bill.id);
        const due = dueNow(bill);
        const every = billEvery(bill);
        const next = nextCharge(bill);
        const days = due ? daysUntilDue(bill.dueDay) : Math.ceil((next - now) / 86400000);
        const urgent = due && !paid && days <= 3;
        const cat = EXPENSE_CATS.find(c => c.id === bill.category);
        return (
          <Card key={bill.id} style={{ borderColor: paid ? "#00C9A722" : urgent ? "#FF6B6B44" : "#2D3548", opacity: paid || !due ? 0.75 : 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 24, flexShrink: 0 }}>{bill.icon||"📋"}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: paid ? "#64748B" : "#F1F5F9", fontSize: 14, fontWeight: 600, textDecoration: paid ? "line-through" : "none" }}>{bill.name}</span>
                  {urgent && <span style={{ background: "#FF6B6B22", border: "1px solid #FF6B6B44", color: "#FF6B6B", fontSize: 9, fontWeight: 700, borderRadius: 4, padding: "1px 5px" }}>DUE SOON</span>}
                </div>
                <div style={{ color: "#64748B", fontSize: 11, marginTop: 2 }}>{cat?.label} - {due ? `Due in ${days}d` : `Next charge ${MONTHS[next.getMonth()]} ${next.getDate()}`}</div>
                {every > 1 && <div style={{ color: "#64748B", fontSize: 11, marginTop: 2 }}>{FREQS.find(f => f.every === every)?.label} - {fmtFull(bill.amount / every)}/mo</div>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                <span style={{ color: paid || !due ? "#64748B" : "#FF922B", fontWeight: 800, fontFamily: "monospace", fontSize: 16 }}>{fmtFull(bill.amount)}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => openEdit(bill)} style={{ background: "transparent", border: "1px solid #2D3548", color: "#64748B", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 11 }}>Edit</button>
                  <button onClick={() => setState(s => ({ ...s, recurringBills: (s.recurringBills||[]).filter(b => b.id !== bill.id) }))} style={{ background: "transparent", border: "1px solid #2D3548", color: "#EF4444", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 11 }}>Del</button>
                  {due && <button onClick={() => togglePaid(bill)} style={{ background: paid ? "#00C9A722" : "#FF922B22", border: `1px solid ${paid ? "#00C9A744" : "#FF922B44"}`, color: paid ? "#00C9A7" : "#FF922B", borderRadius: 6, padding: "3px 10px", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{paid ? "Paid" : "Mark Paid"}</button>}
                </div>
              </div>
            </div>
          </Card>
        );
      })}
      {showAdd && (
        <Modal title={editBill ? "Edit Bill" : "Add Recurring Bill"} icon={fIcon} onClose={() => setShowAdd(false)}>
          <Label>ICON</Label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
            {BILL_ICONS.map(ic => <button key={ic} onClick={() => setFIcon(ic)} style={{ background: fIcon===ic ? "#FF922B33" : "#0F1320", border: `1px solid ${fIcon===ic ? "#FF922B" : "#2D3548"}`, borderRadius: 6, padding: "4px 7px", cursor: "pointer", fontSize: 16 }}>{ic}</button>)}
          </div>
          <Label>BILL NAME</Label>
          <input autoFocus type="text" placeholder="e.g. Netflix, Xfinity..." value={fName} onChange={e => setFName(e.target.value)} style={iStyle()} />
          <Label>HOW OFTEN</Label>
          <select value={fEvery} onChange={e => setFEvery(+e.target.value)} style={iStyle()}>
            {FREQS.map(f => <option key={f.every} value={f.every}>{f.label}</option>)}
          </select>
          {fEvery > 1 && <>
            <Label>MONTH OF A CHARGE</Label>
            <select value={fStart} onChange={e => setFStart(+e.target.value)} style={iStyle()}>
              {MONTHS.map((mo, i) => <option key={mo} value={i}>{mo}</option>)}
            </select>
          </>}
          <Label>{fEvery > 1 ? "AMOUNT PER CHARGE ($)" : "MONTHLY AMOUNT ($)"}</Label>
          <input type="number" placeholder="0.00" step="0.01" value={fAmount} onChange={e => setFAmount(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>CATEGORY</Label>
          <select value={fCat} onChange={e => setFCat(e.target.value)} style={iStyle()}>
            {EXPENSE_CATS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <Label>DUE DAY OF MONTH</Label>
          <input type="number" min="1" max="28" value={fDue} onChange={e => setFDue(+e.target.value)} style={iStyle()} />
          <SaveBtn color="#FF922B" label={editBill ? "Save Changes" : "Add Bill"} onClick={saveBill} />
        </Modal>
      )}
    </div>
  );
}

function K401Tab({ state, setState }) {
  const year = new Date().getFullYear();
  const [showAdd, setShowAdd] = useState(false);
  const [showBalEdit, setShowBalEdit] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [period, setPeriod] = useState("1");
  const [month, setMonth] = useState(new Date().getMonth());
  const [newBal, setNewBal] = useState("");
  const entries = state.k401Entries.slice().reverse();
  const ytdTotal = state.k401Entries.filter(e => e.year === year).reduce((s,e) => s+e.amount, 0);
  const IRS_LIMIT = 23500;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHead label="401(k) CONTRIBUTIONS" color="#845EF7" />
      <Card style={{ borderColor: "#845EF733" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>ACCOUNT BALANCE</div>
            <div style={{ color: "#845EF7", fontSize: 30, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(state.k401AccountBalance || 0)}</div>
            <div style={{ color: "#64748B", fontSize: 11, marginTop: 4 }}>Update when you check your Fidelity statement</div>
          </div>
          <button onClick={() => { setNewBal(state.k401AccountBalance || 0); setShowBalEdit(true); }} style={{ background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Update</button>
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>YTD CONTRIBUTED</div><div style={{ color: "#845EF7", fontSize: 22, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmtFull(ytdTotal)}</div></Card>
        <Card style={{ textAlign: "center" }}><div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>IRS LIMIT {year}</div><div style={{ color: "#00C9A7", fontSize: 22, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{fmt(IRS_LIMIT)}</div></Card>
      </div>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ color: "#CBD5E1", fontSize: 13, fontWeight: 600 }}>Annual Progress</span>
          <span style={{ color: "#845EF7", fontSize: 13, fontWeight: 700 }}>{Math.round((ytdTotal/IRS_LIMIT)*100)}%</span>
        </div>
        <div style={{ background: "#0F1320", borderRadius: 99, height: 10, overflow: "hidden" }}>
          <div style={{ width: `${Math.min((ytdTotal/IRS_LIMIT)*100,100)}%`, height: "100%", background: "#845EF7", borderRadius: 99 }} />
        </div>
        <div style={{ color: "#64748B", fontSize: 11, marginTop: 6 }}>{fmtFull(IRS_LIMIT - ytdTotal)} remaining to max out</div>
      </Card>
      <Card style={{ background: "#0F1320", borderColor: "#845EF733" }}>
        <div style={{ color: "#845EF7", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Why does my amount vary?</div>
        <div style={{ color: "#64748B", fontSize: 12, lineHeight: 1.5 }}>Your 401(k) is set as a percentage of gross pay. Small fluctuations in hours or bonuses shift the dollar amount each period.</div>
      </Card>
      <button onClick={() => { setMonth(new Date().getMonth()); setAmount(""); setNote(""); setPeriod("1"); setShowAdd(true); }} style={{ background: "#845EF722", border: "1px solid #845EF744", color: "#845EF7", borderRadius: 10, padding: 12, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>+ Log Pay Period Contribution</button>
      {entries.length > 0 && (
        <Card>
          <div style={{ color: "#64748B", fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>CONTRIBUTION LOG</div>
          {entries.map(e => (
            <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #2D3548" }}>
              <div>
                <div style={{ color: "#CBD5E1", fontSize: 13 }}>{MONTHS[e.month]} {e.year} - Period {e.payPeriod}</div>
                {e.note && <div style={{ color: "#64748B", fontSize: 11 }}>{e.note}</div>}
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ color: "#845EF7", fontWeight: 700, fontFamily: "monospace" }}>{fmtFull(e.amount)}</span>
                <button onClick={() => setState(s => ({ ...s, k401Entries: s.k401Entries.filter(x => x.id !== e.id) }))} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 14 }}>x</button>
              </div>
            </div>
          ))}
        </Card>
      )}
      {showBalEdit && (
        <Modal title="Update 401(k) Balance" icon="🏦" onClose={() => setShowBalEdit(false)}>
          <Label>CURRENT ACCOUNT BALANCE ($)</Label>
          <input autoFocus type="number" placeholder="0" value={newBal} onChange={e => setNewBal(e.target.value)} style={iStyle({ fontSize: 22, fontWeight: 700 })} />
          <div style={{ color: "#64748B", fontSize: 12, marginTop: 8 }}>Enter the balance from your Fidelity statement</div>
          <SaveBtn color="#845EF7" label="Save Balance" onClick={() => { setState(s => ({ ...s, k401AccountBalance: +newBal })); setShowBalEdit(false); }} />
        </Modal>
      )}
      {showAdd && (
        <Modal title="Log 401(k) Contribution" icon="🏦" onClose={() => setShowAdd(false)}>
          <Label>MONTH</Label>
          <select value={month} onChange={e => setMonth(+e.target.value)} style={iStyle()}>
            {MONTHS.map((m,i) => <option key={i} value={i}>{m} {year}</option>)}
          </select>
          <Label>PAY PERIOD #</Label>
          <input type="number" min="1" max="26" value={period} onChange={e => setPeriod(e.target.value)} style={iStyle()} />
          <Label>AMOUNT WITHHELD ($)</Label>
          <input autoFocus type="number" placeholder="~500" value={amount} onChange={e => setAmount(e.target.value)} style={iStyle({ fontSize: 20, fontWeight: 700 })} />
          <Label>NOTE (optional)</Label>
          <input type="text" placeholder="e.g. 511.23 this period" value={note} onChange={e => setNote(e.target.value)} style={iStyle()} />
          <SaveBtn color="#845EF7" label="Save Contribution" onClick={() => {
            if (!amount || isNaN(+amount)) return;
            setState(s => ({ ...s, k401Entries: [...s.k401Entries, { id: Date.now(), month: +month, year, payPeriod: period, amount: +amount, note }] }));
            setShowAdd(false);
          }} />
        </Modal>
      )}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(load);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    try { localStorage.setItem("fin_v3", JSON.stringify(state)); } catch {}
  }, [state]);

  const tabs = [
    <Dashboard state={state} setState={setState} />,
    <CheckingTab state={state} setState={setState} />,
    <CreditCardTab state={state} setState={setState} />,
    <IncomeTab state={state} setState={setState} />,
    <ExpensesTab state={state} setState={setState} />,
    <RecurringTab state={state} setState={setState} />,
    <K401Tab state={state} setState={setState} />,
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0A0E1A", fontFamily: "system-ui, sans-serif", color: "#F1F5F9" }}>
      <style>{`* { box-sizing: border-box; } select option { background: #1A1F2E; }`}</style>
      <div style={{ background: "#0F1320", borderBottom: "1px solid #2D3548", padding: "14px 16px 0", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 22 }}>💵</span>
            <div>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Money Dashboard</h1>
              <div style={{ color: "#475569", fontSize: 11 }}>Income - Expenses - Accounts - 401(k)</div>
            </div>
          </div>
          <div style={{ display: "flex", overflowX: "auto", paddingBottom: 1 }}>
            {TABS.map((t, i) => (
              <button key={i} onClick={() => setTab(i)} style={{ background: "transparent", borderBottom: tab===i ? "2px solid #00C9A7" : "2px solid transparent", borderTop: "none", borderLeft: "none", borderRight: "none", color: tab===i ? "#00C9A7" : "#64748B", padding: "8px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
                {TAB_ICONS[i]} {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "20px 14px 80px" }}>
        {tabs[tab]}
      </div>
    </div>
  );
}
