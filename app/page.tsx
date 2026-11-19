"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Item = {
  id: string;
  type: "bill" | "subscription" | "document";
  name: string;
  amount?: number | null;
  dueDate: string;
  repeat: "none" | "monthly" | "yearly";
  status: "active" | "done";
  notes?: string | null;
};

type GroupedItems = {
  overdue: Item[];
  dueThisWeek: Item[];
  upcoming: Item[];
};

export default function Home() {
  const [grouped, setGrouped] = useState<GroupedItems>({
    overdue: [],
    dueThisWeek: [],
    upcoming: [],
  });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [type, setType] = useState<"bill" | "subscription" | "document">("bill");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [repeat, setRepeat] = useState<"none" | "monthly" | "yearly">("none");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function refreshItems() {
    try {
      setErrorMsg(null);
      const res = await fetch("/api/items");
      if (!res.ok) {
        throw new Error("Failed to load items");
      }
      const data: GroupedItems = await res.json();
      setGrouped(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error fetching items";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/items")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load items");
        return res.json();
      })
      .then((data: GroupedItems) => {
        if (!cancelled) {
          setGrouped(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Error fetching items");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !dueDate) {
      setErrorMsg("Please fill in both Name and Due Date");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
          amount: amount ? parseFloat(amount) : null,
          dueDate,
          repeat,
          notes: notes.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create item");
      }

      // Reset form
      setName("");
      setAmount("");
      setDueDate("");
      setRepeat("none");
      setNotes("");
      setShowAddModal(false);
      refreshItems();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error adding item";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkPaid(id: string) {
    try {
      const res = await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_paid" }),
      });
      if (!res.ok) throw new Error("Failed to mark item paid");
      refreshItems();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error updating item";
      setErrorMsg(msg);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this item?")) return;
    try {
      const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete item");
      refreshItems();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error deleting item";
      setErrorMsg(msg);
    }
  }

  const overdueCount = grouped.overdue.length;
  const thisWeekCount = grouped.dueThisWeek.length;
  const upcomingCount = grouped.upcoming.length;

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <div className="header-title">
          <span>🛡️</span>
          <div>
            <h1>Life Admin Autopilot</h1>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: "normal" }}>
              Never miss a bill, renewal, or document expiry.
            </p>
          </div>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              setErrorMsg(null);
              setShowAddModal(true);
            }}
          >
            ➕ Add Item
          </button>
          <a href="/api/calendar/export" className="btn btn-outline" download>
            📅 Export Calendar (.ics)
          </a>
          <Link href="/simulator" className="btn btn-whatsapp">
            💬 WhatsApp Simulator
          </Link>
        </div>
      </header>

      {/* Error banner */}
      {errorMsg && (
        <div
          style={{
            background: "var(--danger-bg)",
            color: "var(--danger)",
            padding: "0.75rem 1rem",
            borderRadius: "8px",
            marginBottom: "1.5rem",
            fontSize: "0.9rem",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>⚠️ {errorMsg}</span>
          <button
            onClick={() => setErrorMsg(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="stats-banner">
        <div className="stat-card">
          <div className="stat-label">🚨 Overdue</div>
          <div className="stat-value" style={{ color: overdueCount > 0 ? "var(--danger)" : "inherit" }}>
            {overdueCount}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">⚠️ Due This Week</div>
          <div className="stat-value" style={{ color: thisWeekCount > 0 ? "var(--warning)" : "inherit" }}>
            {thisWeekCount}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">📅 Upcoming</div>
          <div className="stat-value">{upcomingCount}</div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-secondary)" }}>
          Loading your life admin dashboard...
        </div>
      ) : (
        <>
          {/* Overdue Section */}
          <section className="section">
            <h2 className="section-title">
              <span>🚨 Overdue</span>
              <span className="badge badge-overdue">{overdueCount}</span>
            </h2>
            {overdueCount === 0 ? (
              <div className="empty-state">No overdue items. You are completely caught up!</div>
            ) : (
              <div className="items-list">
                {grouped.overdue.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    badgeClass="badge-overdue"
                    onMarkPaid={() => handleMarkPaid(item.id)}
                    onDelete={() => handleDelete(item.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Due This Week Section */}
          <section className="section">
            <h2 className="section-title">
              <span>⚠️ Due This Week</span>
              <span className="badge badge-this-week">{thisWeekCount}</span>
            </h2>
            {thisWeekCount === 0 ? (
              <div className="empty-state">No bills or renewals due in the next 7 days.</div>
            ) : (
              <div className="items-list">
                {grouped.dueThisWeek.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    badgeClass="badge-this-week"
                    onMarkPaid={() => handleMarkPaid(item.id)}
                    onDelete={() => handleDelete(item.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Upcoming Section */}
          <section className="section">
            <h2 className="section-title">
              <span>📅 Upcoming</span>
              <span className="badge badge-upcoming">{upcomingCount}</span>
            </h2>
            {upcomingCount === 0 ? (
              <div className="empty-state">
                No upcoming deadlines tracked. Click <strong>+ Add Item</strong> to start.
              </div>
            ) : (
              <div className="items-list">
                {grouped.upcoming.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    badgeClass="badge-upcoming"
                    onMarkPaid={() => handleMarkPaid(item.id)}
                    onDelete={() => handleDelete(item.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.25rem" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }}>➕ Add New Item</h2>
              <button
                onClick={() => setShowAddModal(false)}
                style={{ background: "none", border: "none", fontSize: "1.25rem", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddItem}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value as Item["type"])}
                >
                  <option value="bill">💳 Bill (Electricity, Rent, Credit Card)</option>
                  <option value="subscription">🔄 Subscription (Netflix, Spotify, Gym)</option>
                  <option value="document">📄 Document (Passport, License, Insurance)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Netflix, Car Insurance, Electricity"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Amount (optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    placeholder="e.g. 649"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Due Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Repeat Interval</label>
                <select
                  className="form-select"
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value as Item["repeat"])}
                >
                  <option value="none">Does not repeat (One-off)</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Policy #12345 or login email"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving..." : "Save Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemRow({
  item,
  badgeClass,
  onMarkPaid,
  onDelete,
}: {
  item: Item;
  badgeClass: string;
  onMarkPaid: () => void;
  onDelete: () => void;
}) {
  const icon = item.type === "bill" ? "💳" : item.type === "subscription" ? "🔄" : "📄";

  return (
    <div className="item-card">
      <div className="item-info">
        <div className="item-name">
          <span>{icon}</span>
          <span>{item.name}</span>
          {item.amount !== null && item.amount !== undefined && (
            <span style={{ color: "var(--primary)", fontWeight: 700 }}>
              ${Number(item.amount).toFixed(2)}
            </span>
          )}
        </div>
        <div className="item-meta">
          <span className={`badge ${badgeClass}`}>Due {item.dueDate}</span>
          {item.repeat !== "none" && (
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              ↻ Repeats {item.repeat}
            </span>
          )}
          {item.notes && (
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              📝 {item.notes}
            </span>
          )}
        </div>
      </div>
      <div className="item-actions">
        <button
          className="btn btn-sm btn-success"
          onClick={onMarkPaid}
          title={item.repeat !== "none" ? "Advance to next renewal cycle" : "Mark completed"}
        >
          ✓ {item.repeat !== "none" ? "Renew / Paid" : "Done"}
        </button>
        <button className="btn btn-sm btn-danger" onClick={onDelete} title="Delete item">
          ✕
        </button>
      </div>
    </div>
  );
}
