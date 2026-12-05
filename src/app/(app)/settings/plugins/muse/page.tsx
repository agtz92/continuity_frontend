"use client";

/**
 * Meta Muse: personal API keys (`cty_…`) for Muse custom connectors.
 *
 * Muse custom connectors take a static Bearer key instead of the OAuth flow
 * Claude uses, so the user creates a key here and pastes it into Muse's secure
 * credential prompt. The raw key comes back only from `createMcpToken` and
 * lives in component state until the user dismisses it. Backend:
 * `core/services/mcp_tokens.py`. Keys read by default; Studio/Admin can mint
 * a short-lived "write" key that creates and edits but never deletes nor
 * kills/archives (the server enforces all of it, including the plan).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client";
import { useTranslations } from "next-intl";
import { ArrowLeft, Copy, KeyRound, Lock, Trash2 } from "lucide-react";
import { SettingsShell } from "@/components/settings/SettingsShell";
import { assistantBaseUrl, getUsage } from "@/lib/assistantApi";
import {
  CREATE_MCP_TOKEN,
  MCP_TOKENS_QUERY,
  REVOKE_MCP_TOKEN,
} from "@/lib/graphql";
import { toast } from "@/lib/toast";

const CONNECTOR_URL = `${assistantBaseUrl}/mcp/`;
const READ_EXPIRY_OPTIONS = [30, 90, 365] as const;
const WRITE_EXPIRY_OPTIONS = [7, 30] as const;
const WRITE_PLANS = new Set(["studio", "admin"]);
type Access = "read" | "write";

type McpToken = {
  id: string;
  name: string;
  prefix: string;
  scope: string;
  created: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
};

export default function MusePluginPage() {
  const t = useTranslations("settings.plugins.muse");

  const { data, refetch } = useQuery<{ mcpTokens: McpToken[] }>(
    MCP_TOKENS_QUERY,
    { fetchPolicy: "cache-and-network" }
  );
  const keys = data?.mcpTokens ?? [];

  const [name, setName] = useState("Muse");
  const [expiry, setExpiry] = useState<number>(90);
  const [access, setAccess] = useState<Access>("read");
  const [newKey, setNewKey] = useState<string | null>(null);
  // Only offer write keys where the server would mint them; it re-checks.
  const [canWrite, setCanWrite] = useState(false);
  useEffect(() => {
    let alive = true;
    getUsage()
      .then((u) => alive && setCanWrite(WRITE_PLANS.has(u.plan)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const expiryOptions =
    access === "write" ? WRITE_EXPIRY_OPTIONS : READ_EXPIRY_OPTIONS;
  const changeAccess = (next: Access) => {
    setAccess(next);
    setExpiry(next === "write" ? 30 : 90);
  };

  const [createKey, { loading: creating }] = useMutation<{
    createMcpToken: { token: string; key: McpToken };
  }>(CREATE_MCP_TOKEN, {
    onCompleted: (res) => {
      setNewKey(res.createMcpToken.token);
      refetch();
    },
    onError: (e) => toast.error(e.message || t("createError")),
  });

  const [revokeKey, { loading: revoking }] = useMutation(REVOKE_MCP_TOKEN, {
    onCompleted: () => {
      toast.success(t("revoked"));
      refetch();
    },
    onError: () => toast.error(t("revokeError")),
  });

  const prompt = t(access === "write" ? "promptWrite" : "prompt", {
    url: CONNECTOR_URL,
  });

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("copied"));
    } catch {
      /* clipboard unavailable — no-op */
    }
  };

  const formatDate = (value: string | null) => {
    if (!value) return "";
    try {
      return new Date(value).toLocaleDateString();
    } catch {
      return "";
    }
  };

  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];

  return (
    <SettingsShell title={t("title")} description={t("description")}>
      <Link
        href="/settings/plugins"
        className="inline-flex items-center gap-1.5 text-text-muted hover:text-text mb-4 text-sm group"
      >
        <ArrowLeft
          size={14}
          className="transition-transform group-hover:-translate-x-0.5"
        />
        Plugins
      </Link>

      <section className="bg-surface border border-border rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-text">{t("howToTitle")}</h2>
        <ol className="space-y-3">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-3 text-sm text-text-muted">
              <span className="shrink-0 w-5 h-5 rounded-full bg-surface border border-border flex items-center justify-center text-[11px] font-semibold text-text">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        <CopyField
          label={t("urlLabel")}
          value={CONNECTOR_URL}
          buttonLabel={t("copyButton")}
          onCopy={copy}
        />
        <div className="space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-text-muted font-semibold">
            {t("promptLabel")}
          </div>
          <div className="flex items-start gap-2">
            <p className="flex-1 min-w-0 bg-surface border border-border rounded-lg px-3 py-2 text-xs text-text leading-relaxed">
              {prompt}
            </p>
            <button
              type="button"
              onClick={() => copy(prompt)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-border hover:opacity-80 rounded-lg text-sm text-text transition-opacity shrink-0"
            >
              <Copy size={14} />
              {t("copyButton")}
            </button>
          </div>
        </div>
      </section>

      <section className="bg-surface border border-border rounded-lg p-5 mt-4 space-y-4">
        <h2 className="text-sm font-semibold text-text">{t("keysTitle")}</h2>

        {newKey ? (
          <div className="rounded-lg border border-accent-a35 bg-accent-a12 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-text">
              <KeyRound size={16} className="text-accent" />
              {t("newKeyTitle")}
            </div>
            <CopyField
              value={newKey}
              buttonLabel={t("copyButton")}
              onCopy={copy}
            />
            <p className="text-xs text-text-muted">{t("newKeyNote")}</p>
            <button
              type="button"
              onClick={() => setNewKey(null)}
              className="px-3 py-1.5 rounded-lg border border-border text-sm text-text hover:bg-bg transition-colors"
            >
              {t("done")}
            </button>
          </div>
        ) : (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              createKey({
                variables: {
                  name: name.trim(),
                  expiresInDays: expiry,
                  scope: access,
                },
              });
            }}
          >
            <label className="flex-1 min-w-[10rem] space-y-1">
              <span className="block text-xs text-text-muted">
                {t("nameLabel")}
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder={t("namePlaceholder")}
                className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text"
              />
            </label>
            {canWrite && (
              <label className="space-y-1">
                <span className="block text-xs text-text-muted">
                  {t("accessLabel")}
                </span>
                <select
                  value={access}
                  onChange={(e) => changeAccess(e.target.value as Access)}
                  className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text"
                >
                  <option value="read">{t("accessRead")}</option>
                  <option value="write">{t("accessWrite")}</option>
                </select>
              </label>
            )}
            <label className="space-y-1">
              <span className="block text-xs text-text-muted">
                {t("expiryLabel")}
              </span>
              <select
                value={expiry}
                onChange={(e) => setExpiry(Number(e.target.value))}
                className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text"
              >
                {expiryOptions.map((d) => (
                  <option key={d} value={d}>
                    {t("expiryDays", { days: d })}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent text-bg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <KeyRound size={14} />
              {t("create")}
            </button>
            {access === "write" && (
              <p className="basis-full text-xs text-text-muted">
                {t("accessWriteNote")}
              </p>
            )}
          </form>
        )}

        {keys.length === 0 ? (
          <p className="text-xs text-text-muted">{t("keysEmpty")}</p>
        ) : (
          <ul className="space-y-2">
            {keys.map((k) => (
              <li
                key={k.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-text truncate">
                    {k.name}{" "}
                    <span className="text-xs text-text-muted">
                      {k.scope === "write" ? t("scopeWrite") : t("scopeRead")}
                    </span>{" "}
                    <code className="text-xs text-text-muted font-mono">
                      {k.prefix}…
                    </code>
                  </div>
                  <div className="text-xs text-text-muted mt-0.5">
                    {t("createdOn", { date: formatDate(k.created) })} ·{" "}
                    {k.expiresAt
                      ? t("expiresOn", { date: formatDate(k.expiresAt) })
                      : t("neverExpires")}{" "}
                    ·{" "}
                    {k.lastUsedAt
                      ? t("lastUsed", { date: formatDate(k.lastUsedAt) })
                      : t("neverUsed")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => revokeKey({ variables: { id: k.id } })}
                  disabled={revoking}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm text-text hover:bg-bg transition-colors disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  {t("revoke")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-surface border border-border rounded-lg p-5 mt-4">
        <div className="flex items-start gap-3">
          <Lock size={16} className="text-text-muted shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-medium text-text">
              {t("privacyTitle")}
            </div>
            <p className="text-xs text-text-muted mt-1">{t("privacyNote")}</p>
          </div>
        </div>
      </section>
    </SettingsShell>
  );
}

function CopyField({
  label,
  value,
  buttonLabel,
  onCopy,
}: {
  label?: string;
  value: string;
  buttonLabel: string;
  onCopy: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="text-[11px] uppercase tracking-wider text-text-muted font-semibold">
          {label}
        </div>
      )}
      <div className="flex items-center gap-2">
        <code className="flex-1 min-w-0 truncate bg-surface border border-border rounded-lg px-3 py-2 text-xs text-text font-mono">
          {value}
        </code>
        <button
          type="button"
          onClick={() => onCopy(value)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-border hover:opacity-80 rounded-lg text-sm text-text transition-opacity shrink-0"
        >
          <Copy size={14} />
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}
