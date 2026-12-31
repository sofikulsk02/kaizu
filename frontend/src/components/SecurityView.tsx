"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Api, SecurityCredential, CredentialFieldItem } from "../lib/api";
import {
  ShieldCheck,
  Plus,
  Search,
  Pin,
  PinOff,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  X,
  ExternalLink,
  KeyRound,
  AlertCircle,
  Lock,
} from "lucide-react";
import { Portal } from "./Portal";

const DEFAULT_CATEGORIES = [
  "Database",
  "Cloud",
  "Hosting",
  "API Key",
  "Account",
  "General",
];

// Session-only memory cache (never persisted to localStorage) for instant tab switches
let sessionSecurityCache: SecurityCredential[] | null = null;

export const SecurityView: React.FC = () => {
  const [credentials, setCredentials] = useState<SecurityCredential[]>(
    () => sessionSecurityCache || []
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => sessionSecurityCache === null);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // Reveal & copy tracking
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Modal editor state
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editingCard, setEditingCard] = useState<SecurityCredential | null>(null);
  const [formTitle, setFormTitle] = useState<string>("");
  const [formCategory, setFormCategory] = useState<string>("Database");
  const [formAccount, setFormAccount] = useState<string>("");
  const [formPassword, setFormPassword] = useState<string>("");
  const [showFormPassword, setShowFormPassword] = useState<boolean>(false);
  const [formUrl, setFormUrl] = useState<string>("");
  const [formFields, setFormFields] = useState<CredentialFieldItem[]>([]);
  const [formNotes, setFormNotes] = useState<string>("");
  const [formPinned, setFormPinned] = useState<boolean>(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Delete confirmation modal
  const [deletingCard, setDeletingCard] = useState<SecurityCredential | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchCredentials = useCallback(async () => {
    if (sessionSecurityCache === null) {
      setIsLoading(true);
    }
    try {
      setError(null);
      const data = await Api.getSecurityCredentials();
      const list = Array.isArray(data) ? data : [];
      sessionSecurityCache = list;
      setCredentials(list);
    } catch (err: any) {
      if (sessionSecurityCache === null) {
        setError(err.message || "Failed to load security vault");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCredentials();
  }, [fetchCredentials]);

  useEffect(() => {
    if (credentials.length > 0 || sessionSecurityCache !== null) {
      sessionSecurityCache = credentials;
    }
  }, [credentials]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    credentials.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [credentials]);

  const filteredCredentials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return credentials.filter((c) => {
      if (selectedCategory !== "ALL" && c.category !== selectedCategory) return false;
      if (!q) return true;
      const parts = [
        c.title,
        c.category,
        c.account || "",
        c.url || "",
        c.notes || "",
        ...c.fields.flatMap((f) => [f.label, f.isSecret ? "" : f.value]),
      ];
      return parts.some((p) => p.toLowerCase().includes(q));
    });
  }, [credentials, searchQuery, selectedCategory]);

  const pinnedCards = useMemo(
    () => filteredCredentials.filter((c) => c.isPinned),
    [filteredCredentials]
  );
  const otherCards = useMemo(
    () => filteredCredentials.filter((c) => !c.isPinned),
    [filteredCredentials]
  );

  const toggleReveal = (key: string) => {
    setRevealedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopy = async (key: string, value: string | null | undefined) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {}
  };

  const handleOpenCreate = () => {
    setEditingCard(null);
    setFormTitle("");
    setFormCategory("Database");
    setFormAccount("");
    setFormPassword("");
    setShowFormPassword(false);
    setFormUrl("");
    setFormFields([]);
    setFormNotes("");
    setFormPinned(false);
    setEditorError(null);
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (card: SecurityCredential) => {
    setEditingCard(card);
    setFormTitle(card.title);
    setFormCategory(card.category || "General");
    setFormAccount(card.account || "");
    setFormPassword(card.password || "");
    setShowFormPassword(false);
    setFormUrl(card.url || "");
    setFormFields(
      Array.isArray(card.fields)
        ? card.fields.map((f) => ({ ...f }))
        : []
    );
    setFormNotes(card.notes || "");
    setFormPinned(card.isPinned);
    setEditorError(null);
    setIsEditorOpen(true);
  };

  const handleCloseEditor = () => {
    if (isSaving) return;
    setIsEditorOpen(false);
    setEditingCard(null);
  };

  const handleAddCustomField = () => {
    setFormFields((prev) => [...prev, { label: "", value: "", isSecret: false }]);
  };

  const handleUpdateCustomField = (
    idx: number,
    patch: Partial<CredentialFieldItem>
  ) => {
    setFormFields((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveCustomField = (idx: number) => {
    setFormFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = formTitle.trim();
    if (!trimmedTitle) {
      setEditorError("Card title is required (e.g. Neon DB or AWS Account).");
      return;
    }

    const cleanFields = formFields
      .map((f) => ({
        label: f.label.trim(),
        value: f.value.trim(),
        isSecret: Boolean(f.isSecret),
      }))
      .filter((f) => f.label || f.value);

    if (cleanFields.some((f) => !f.label)) {
      setEditorError("Please provide a label for every custom detail row.");
      return;
    }

    try {
      setIsSaving(true);
      setEditorError(null);

      const payload = {
        title: trimmedTitle,
        category: formCategory.trim() || "General",
        account: formAccount.trim() || null,
        password: formPassword.trim() || null,
        url: formUrl.trim() || null,
        fields: cleanFields,
        notes: formNotes.trim() || null,
        isPinned: formPinned,
      };

      if (editingCard) {
        const updated = await Api.updateSecurityCredential(editingCard.id, payload);
        setCredentials((prev) =>
          prev.map((c) => (c.id === editingCard.id ? updated : c))
        );
      } else {
        const created = await Api.createSecurityCredential(payload);
        setCredentials((prev) => [created, ...prev]);
      }

      setIsEditorOpen(false);
      setEditingCard(null);
    } catch (err: any) {
      setEditorError(err.message || "Failed to save credential card");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePin = async (card: SecurityCredential) => {
    const nextPinned = !card.isPinned;
    setCredentials((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, isPinned: nextPinned } : c))
    );
    try {
      const updated = await Api.updateSecurityCredential(card.id, {
        isPinned: nextPinned,
      });
      setCredentials((prev) =>
        prev
          .map((c) => (c.id === card.id ? updated : c))
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      );
    } catch (err: any) {
      setCredentials((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, isPinned: card.isPinned } : c))
      );
      setError(err.message || "Failed to update pin state");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCard || isDeleting) return;
    try {
      setIsDeleting(true);
      await Api.deleteSecurityCredential(deletingCard.id);
      setCredentials((prev) => prev.filter((c) => c.id !== deletingCard.id));
      setDeletingCard(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete credential card");
    } finally {
      setIsDeleting(false);
    }
  };

  const renderCard = (card: SecurityCredential) => {
    const pwdKey = `${card.id}:password`;
    const isPwdVisible = !!revealedIds[pwdKey];

    return (
      <div
        key={card.id}
        className="paper-card p-5 bg-[var(--surface-primary)] border border-[var(--border-default)] hover:border-[var(--forest-green)]/45 transition-all flex flex-col justify-between space-y-4 shadow-2xs"
      >
        {/* Card Header */}
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h3 className="text-base font-extrabold text-[var(--text-heading)] break-words">
                  {card.title}
                </h3>
                <span className="inline-flex items-center rounded-md bg-[var(--pale-sage)] px-2 py-0.5 text-[10px] font-bold text-[var(--forest-green)] border border-[var(--border-default)]">
                  {card.category}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-1 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePin(card)}
                title={card.isPinned ? "Unpin card" : "Pin card"}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  card.isPinned
                    ? "bg-[var(--pale-sage)] text-[var(--forest-green)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                }`}
              >
                {card.isPinned ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => handleOpenEdit(card)}
                title="Edit card"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)] transition cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeletingCard(card)}
                title="Delete card"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Structured Credential Fields */}
          <div className="space-y-2 pt-1">
            {card.account && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-secondary)] px-3 py-2 border border-[var(--border-subtle)]">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Account / Email
                  </div>
                  <div className="text-xs font-semibold text-[var(--text-heading)] truncate">
                    {card.account}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(`${card.id}:account`, card.account)}
                  title="Copy account"
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--forest-green)] hover:bg-[var(--surface-primary)] cursor-pointer shrink-0"
                >
                  {copiedKey === `${card.id}:account` ? (
                    <Check className="h-3.5 w-3.5 text-[var(--forest-green)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}

            {card.password && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-secondary)] px-3 py-2 border border-[var(--border-subtle)]">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Password / Secret
                  </div>
                  <div className="text-xs font-mono font-semibold text-[var(--text-heading)] break-all">
                    {isPwdVisible ? card.password : "••••••••••••"}
                  </div>
                </div>
                <div className="flex items-center space-x-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleReveal(pwdKey)}
                    title={isPwdVisible ? "Hide secret" : "Reveal secret"}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)] cursor-pointer"
                  >
                    {isPwdVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(pwdKey, card.password)}
                    title="Copy password"
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--forest-green)] hover:bg-[var(--surface-primary)] cursor-pointer"
                  >
                    {copiedKey === pwdKey ? (
                      <Check className="h-3.5 w-3.5 text-[var(--forest-green)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {card.url && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-secondary)] px-3 py-2 border border-[var(--border-subtle)]">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    URL / Endpoint
                  </div>
                  <div className="text-xs font-medium text-[var(--forest-green)] truncate">
                    {card.url}
                  </div>
                </div>
                <div className="flex items-center space-x-1 shrink-0">
                  {/^https?:\/\//i.test(card.url) && (
                    <a
                      href={card.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open URL"
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--forest-green)] hover:bg-[var(--surface-primary)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(`${card.id}:url`, card.url)}
                    title="Copy URL"
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--forest-green)] hover:bg-[var(--surface-primary)] cursor-pointer"
                  >
                    {copiedKey === `${card.id}:url` ? (
                      <Check className="h-3.5 w-3.5 text-[var(--forest-green)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Custom Detail Rows */}
            {card.fields && card.fields.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {card.fields.map((field, idx) => {
                  const fieldKey = `${card.id}:field:${idx}`;
                  const isSecret = Boolean(field.isSecret);
                  const isVisible = !isSecret || !!revealedIds[fieldKey];
                  return (
                    <div
                      key={fieldKey}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-secondary)]/70 px-3 py-1.5 border border-[var(--border-subtle)]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          {field.label}
                        </div>
                        <div
                          className={`text-xs break-all ${
                            isSecret ? "font-mono font-semibold" : "font-medium"
                          } text-[var(--text-heading)]`}
                        >
                          {isVisible ? field.value || "—" : "••••••••••••"}
                        </div>
                      </div>
                      {field.value && (
                        <div className="flex items-center space-x-1 shrink-0">
                          {isSecret && (
                            <button
                              type="button"
                              onClick={() => toggleReveal(fieldKey)}
                              title={isVisible ? "Hide" : "Reveal"}
                              className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                            >
                              {isVisible ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(fieldKey, field.value)}
                            title={`Copy ${field.label}`}
                            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--forest-green)] cursor-pointer"
                          >
                            {copiedKey === fieldKey ? (
                              <Check className="h-3.5 w-3.5 text-[var(--forest-green)]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Notes */}
            {card.notes && (
              <div className="rounded-lg bg-[var(--surface-inset)]/60 px-3 py-2 border border-[var(--border-subtle)]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
                  Details / Notes
                </div>
                <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap break-words leading-relaxed">
                  {card.notes}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer timestamp */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center space-x-1">
            <Lock className="h-3 w-3 text-[var(--forest-green)]" />
            <span>Encrypted at rest</span>
          </span>
          <span>
            Updated{" "}
            {new Date(card.updatedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-heading)]">
              Security Vault
            </h1>
            <span className="inline-flex items-center rounded-full bg-[var(--pale-sage)] px-2.5 py-0.5 text-xs font-bold text-[var(--forest-green)] border border-[var(--border-default)]">
              {credentials.length}
            </span>
          </div>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Encrypted personal cards for your databases, AWS accounts, API keys, and credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="paper-btn-primary px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 rounded-xl cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Credential Card</span>
        </button>
      </div>

      {/* Search + Category Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by service, account, URL, or notes..."
            className="w-full rounded-xl bg-[var(--surface-primary)] border border-[var(--border-default)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--forest-green)]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer shrink-0 ${
              selectedCategory === "ALL"
                ? "bg-[var(--forest-green)] text-white border-[var(--forest-green)]"
                : "bg-[var(--surface-primary)] text-[var(--text-muted)] border-[var(--border-default)] hover:text-[var(--text-heading)]"
            }`}
          >
            All
          </button>
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer shrink-0 ${
                selectedCategory === cat
                  ? "bg-[var(--forest-green)] text-white border-[var(--forest-green)]"
                  : "bg-[var(--surface-primary)] text-[var(--text-muted)] border-[var(--border-default)] hover:text-[var(--text-heading)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50/90 px-4 py-3 text-xs text-red-800 flex items-center space-x-2">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Cards Grid */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-52 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-default)] animate-pulse"
            />
          ))}
        </div>
      ) : filteredCredentials.length === 0 ? (
        <div className="paper-card p-10 text-center bg-[var(--surface-primary)] border border-dashed border-[var(--border-strong)] space-y-3">
          <ShieldCheck className="h-9 w-9 mx-auto text-[var(--forest-green)] opacity-70" />
          <div className="text-sm font-bold text-[var(--text-heading)]">
            {credentials.length === 0
              ? "No credential cards saved yet"
              : "No matching credential cards"}
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            Store cards for Neon DB instances, AWS accounts, hosting keys, and anything else you want encrypted and easy to reference.
          </p>
          {credentials.length === 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="paper-btn-primary px-4 py-2 text-xs font-bold rounded-xl inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Card</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {pinnedCards.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Pin className="h-3.5 w-3.5 text-[var(--forest-green)]" />
                <span>Pinned ({pinnedCards.length})</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pinnedCards.map(renderCard)}
              </div>
            </div>
          )}

          {otherCards.length > 0 && (
            <div className="space-y-3">
              {pinnedCards.length > 0 && (
                <div className="flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>All Cards ({otherCards.length})</span>
                </div>
              )}
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {otherCards.map(renderCard)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isEditorOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="paper-card w-full max-w-xl bg-[var(--surface-dialog)] border border-[var(--border-default)] rounded-2xl shadow-2xl p-6 space-y-5 my-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--pale-sage)] text-[var(--forest-green)]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[var(--text-heading)]">
                      {editingCard ? "Edit Credential Card" : "New Credential Card"}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Sensitive fields are AES-256 encrypted before saving.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseEditor}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {editorError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {editorError}
                </div>
              )}

              <form onSubmit={handleSaveCard} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[var(--text-heading)] mb-1">
                      Card Title *
                    </label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g., Neon DB - Kaizu Prod"
                      required
                      className="w-full rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-default)] px-3 py-2 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--text-heading)] mb-1">
                      Category
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-default)] px-3 py-2 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                    >
                      {DEFAULT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[var(--text-heading)] mb-1">
                      Account / Email / Username
                    </label>
                    <input
                      type="text"
                      value={formAccount}
                      onChange={(e) => setFormAccount(e.target.value)}
                      placeholder="e.g., rajibsk563@gmail.com"
                      className="w-full rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-default)] px-3 py-2 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--text-heading)] mb-1">
                      Password / Secret
                    </label>
                    <div className="relative">
                      <input
                        type={showFormPassword ? "text" : "password"}
                        value={formPassword}
                        onChange={(e) => setFormPassword(e.target.value)}
                        placeholder="Password or secret key"
                        className="w-full rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-default)] pl-3 pr-9 py-2 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormPassword((p) => !p)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                      >
                        {showFormPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-heading)] mb-1">
                    URL / Console / Host
                  </label>
                  <input
                    type="text"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="e.g., https://console.neon.tech or aws.amazon.com"
                    className="w-full rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-default)] px-3 py-2 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                  />
                </div>

                {/* Custom Key-Value Detail Fields */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[var(--text-heading)]">
                      Extra Details (Account ID, DB Name, Connection String, Region...)
                    </label>
                    <button
                      type="button"
                      onClick={handleAddCustomField}
                      className="text-xs font-bold text-[var(--forest-green)] hover:underline inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Field</span>
                    </button>
                  </div>

                  {formFields.map((field, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-[var(--surface-secondary)]/60 p-2 rounded-xl border border-[var(--border-subtle)]"
                    >
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) =>
                          handleUpdateCustomField(idx, { label: e.target.value })
                        }
                        placeholder="Label (e.g. Region)"
                        className="col-span-4 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-default)] px-2.5 py-1.5 text-xs text-[var(--text-heading)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={field.value}
                        onChange={(e) =>
                          handleUpdateCustomField(idx, { value: e.target.value })
                        }
                        placeholder="Value"
                        className="col-span-5 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-default)] px-2.5 py-1.5 text-xs text-[var(--text-heading)] focus:outline-none"
                      />
                      <label className="col-span-2 flex items-center justify-center space-x-1 text-[11px] font-semibold text-[var(--text-muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(field.isSecret)}
                          onChange={(e) =>
                            handleUpdateCustomField(idx, { isSecret: e.target.checked })
                          }
                          className="rounded"
                        />
                        <span>Secret</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomField(idx)}
                        className="col-span-1 flex justify-center text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-heading)] mb-1">
                    Notes / What&apos;s stored here
                  </label>
                  <textarea
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    rows={3}
                    placeholder="e.g., Contains kaizu prod DB + auth tables; backup bucket in ap-south-1..."
                    className="w-full rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-default)] px-3 py-2 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)]">
                  <label className="inline-flex items-center space-x-2 text-xs font-bold text-[var(--text-heading)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formPinned}
                      onChange={(e) => setFormPinned(e.target.checked)}
                      className="rounded"
                    />
                    <span>Pin card to top</span>
                  </label>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handleCloseEditor}
                      className="paper-btn-secondary px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="paper-btn-primary px-5 py-2 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                    >
                      {isSaving ? "Saving..." : editingCard ? "Save Changes" : "Save Card"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCard && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="paper-card w-full max-w-sm bg-[var(--surface-dialog)] border border-[var(--border-default)] rounded-2xl p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-extrabold text-[var(--text-heading)]">
                Delete Credential Card?
              </h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Are you sure you want to delete <span className="font-bold text-[var(--text-heading)]">{deletingCard.title}</span>? This cannot be undone.
              </p>
              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingCard(null)}
                  className="paper-btn-secondary px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};
