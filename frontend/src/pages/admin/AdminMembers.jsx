import { useEffect, useState } from "react";
import api from "../../api";
import AuthImage from "../../components/AuthImage";

const KYC_SLOTS = [
  ["profile_photo", "Profile Photo"], ["aadhaar_front", "Aadhaar Front"],
  ["aadhaar_back", "Aadhaar Back"], ["pan_front", "PAN Front"], ["pan_back", "PAN Back"],
];

export default function AdminMembers() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [kyc, setKyc] = useState(null); // {member, documents}
  const [editName, setEditName] = useState(null); // {member_id, name}
  const [resetPw, setResetPw] = useState(null); // {member_id, newPassword}
  const [busy, setBusy] = useState(false);

  const openKyc = async (id) => {
    const { data } = await api.get(`/admin/members/${id}/kyc`);
    setKyc(data);
  };

  const load = () => api.get("/admin/members", { params: { q: q || undefined } }).then((r) => setRows(r.data));
  useEffect(() => { load(); }, [q]);

  const toggle = async (id) => { await api.post(`/admin/members/${id}/block`); load(); };
  const activate = async (id) => {
    if (!window.confirm(`Activate ${id}? This greens their ID without requiring a self-purchase.`)) return;
    try { await api.post(`/admin/members/${id}/activate`); load(); }
    catch (e) { alert(e.friendlyMessage || e.response?.data?.detail || "Failed"); }
  };
  const payRank = async (id) => {
    const { data } = await api.post(`/admin/members/${id}/pay-rank-bonus`);
    if (data.paid.length === 0) alert("No pending rank bonus for this member.");
    else alert("Paid rank bonuses: " + data.paid.map((p) => `${p.name} ₹${p.bonus}`).join(", "));
    load();
  };
  const saveEditName = async () => {
    setBusy(true);
    try {
      await api.put(`/admin/members/${editName.member_id}/name`, { name: editName.name.trim() });
      setEditName(null);
      load();
    } catch (e) {
      alert(e.friendlyMessage || e.response?.data?.detail || "Failed");
    } finally {
      setBusy(false);
    }
  };
  const saveResetPw = async () => {
    setBusy(true);
    try {
      await api.post(`/admin/members/${resetPw.member_id}/reset-password`, { new_password: resetPw.newPassword.trim() });
      setResetPw(null);
      load();
    } catch (e) {
      alert(e.friendlyMessage || e.response?.data?.detail || "Failed");
    } finally {
      setBusy(false);
    }
  };
  const RANK_NAMES = ["—","Winner","Achiever","Warrior","Champion","Master","Commander","Royal Exec","Imperial","Diamond","Crown","King","Global Icon"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-herb-800">Members</h1>
        <input className="input max-w-xs" placeholder="Search name / ID…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-herb-50 text-left text-xs uppercase text-herb-600">
            <tr><th className="px-4 py-3">Member ID</th><th className="px-4 py-3">Portal</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Rank</th><th className="px-4 py-3">Wallet</th><th className="px-4 py-3">Earned</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-herb-50">
            {rows.map((m) => (
              <tr key={m.member_id}>
                <td className="px-4 py-3 font-semibold text-marigold-600">{m.member_id}</td>
                <td className="px-4 py-3">
                  <span className={`chip ${m.segment === "direct" ? "bg-marigold-50 text-marigold-700" : "bg-herb-50 text-herb-700"}`}>
                    {m.segment === "direct" ? "Direct" : "MLM"}
                  </span>
                </td>
                <td className="px-4 py-3 text-herb-800">{m.name}</td>
                <td className="px-4 py-3">
                  {m.segment === "mlm" && m.rank_level > 0
                    ? <span className="chip bg-herb-50 text-herb-700">{RANK_NAMES[m.rank_level]}</span>
                    : <span className="text-herb-300">—</span>}
                </td>
                <td className="px-4 py-3">₹{Number(m.wallet_balance).toFixed(2)}</td>
                <td className="px-4 py-3">₹{Number(m.total_earned).toFixed(2)}</td>
                <td className="px-4 py-3">
                  {m.is_blocked
                    ? <span className="chip bg-red-50 text-red-600">Blocked</span>
                    : <span className={`chip ${m.is_active ? "bg-herb-100 text-herb-700" : "bg-slate-100 text-slate-500"}`}>{m.is_active ? "Active" : "Inactive"}</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openKyc(m.member_id)} className="mr-2 text-herb-600 hover:underline">KYC</button>
                  <button onClick={() => setEditName({ member_id: m.member_id, name: m.name })} className="mr-2 text-herb-600 hover:underline">Edit Name</button>
                  <button onClick={() => setResetPw({ member_id: m.member_id, newPassword: "" })} className="mr-2 text-herb-600 hover:underline">Reset Password</button>
                  {!m.is_active && !m.is_blocked && (
                    <button onClick={() => activate(m.member_id)} className="mr-2 font-semibold text-herb-600 hover:underline">Activate</button>
                  )}
                  {m.segment === "mlm" && m.rank_level > m.rank_bonus_paid_level && (
                    <button onClick={() => payRank(m.member_id)} className="mr-2 font-semibold text-marigold-600 hover:underline">Pay Rank Bonus</button>
                  )}
                  <button onClick={() => toggle(m.member_id)} className={m.is_blocked ? "text-herb-600 hover:underline" : "text-red-500 hover:underline"}>
                    {m.is_blocked ? "Unblock" : "Block"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="p-8 text-center text-herb-400">No members found.</div>}
      </div>

      {kyc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setKyc(null)}>
          <div className="card max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-herb-800">{kyc.member.name} · {kyc.member.member_id}</h2>
                <div className="text-sm text-herb-500">📞 {kyc.member.phone} · {kyc.member.address || "—"}</div>
              </div>
              <button onClick={() => setKyc(null)} className="text-2xl leading-none text-herb-400 hover:text-herb-700">×</button>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              <div><span className="text-herb-500">PAN:</span> {kyc.member.pan || "—"}</div>
              <div><span className="text-herb-500">Aadhaar:</span> {kyc.member.aadhaar || "—"}</div>
              <div><span className="text-herb-500">Bank:</span> {kyc.member.bank_name || "—"}</div>
              <div><span className="text-herb-500">A/C:</span> {kyc.member.bank_account || "—"}</div>
              <div><span className="text-herb-500">IFSC:</span> {kyc.member.bank_ifsc || "—"}</div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {KYC_SLOTS.map(([type, label]) => (
                <div key={type} className="rounded-xl border border-herb-100 p-2 text-center">
                  <div className="mb-1 text-xs font-semibold text-herb-700">{label}</div>
                  {kyc.documents[type]?.uploaded ? (
                    <AuthImage
                      path={`/admin/members/${kyc.member.member_id}/kyc/${type}/file`}
                      className="h-28 w-full rounded object-cover"
                      alt={label}
                      fallback={<div className="grid h-28 place-items-center text-xs text-herb-400">N/A</div>}
                    />
                  ) : (
                    <div className="grid h-28 place-items-center rounded bg-herb-50 text-xs text-herb-300">Not uploaded</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {editName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setEditName(null)}>
          <div className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-herb-800">Edit Name · {editName.member_id}</h2>
              <button onClick={() => setEditName(null)} className="text-2xl leading-none text-herb-400 hover:text-herb-700">×</button>
            </div>
            <div>
              <label className="label">Name</label>
              <input
                className="input"
                value={editName.name}
                onChange={(e) => setEditName({ ...editName, name: e.target.value })}
                autoFocus
              />
            </div>
            <button
              onClick={saveEditName}
              disabled={busy || !editName.name.trim()}
              className="btn-primary mt-5 w-full"
            >
              {busy ? "Saving…" : "Save Name"}
            </button>
          </div>
        </div>
      )}

      {resetPw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setResetPw(null)}>
          <div className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-herb-800">Reset Password · {resetPw.member_id}</h2>
              <button onClick={() => setResetPw(null)} className="text-2xl leading-none text-herb-400 hover:text-herb-700">×</button>
            </div>
            <div>
              <label className="label">Set New Password</label>
              <input
                className="input"
                type="text"
                placeholder="New password (min 6 characters)"
                value={resetPw.newPassword}
                onChange={(e) => setResetPw({ ...resetPw, newPassword: e.target.value })}
                autoFocus
              />
              <p className="mt-1 text-xs text-herb-400">
                A member's old password can never be shown — it's one-way encrypted and not stored anywhere in
                readable form, by us or anyone. Set a new one here (shown in plain text as you type) and tell it
                to the member.
              </p>
            </div>
            <button
              onClick={saveResetPw}
              disabled={busy || resetPw.newPassword.trim().length < 6}
              className="btn-primary mt-5 w-full"
            >
              {busy ? "Saving…" : "Reset Password"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
