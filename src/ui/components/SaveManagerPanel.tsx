import { useEffect, useState } from "react";
import type { SaveMeta } from "../../core/persistence/local-storage";
import { useI18n } from "../../i18n";

export interface SaveManagerPanelProps {
  readonly listSaves: () => SaveMeta[];
  readonly onSave: (name?: string) => void;
  readonly onLoad: (id: string) => void;
  readonly onDelete: (id: string) => void;
  readonly onRename: (id: string, name: string) => void;
  readonly disabled?: boolean;
}

export function SaveManagerPanel({
  listSaves,
  onSave,
  onLoad,
  onDelete,
  onRename,
  disabled = false,
}: SaveManagerPanelProps) {
  const { t } = useI18n();
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  function refresh() {
    setSaves(listSaves());
  }

  useEffect(() => {
    refresh();
  }, [listSaves]);

  return (
    <div className="save-manager-panel" data-testid="save-manager">
      <h3>{t("save.title")}</h3>

      <div className="save-new">
        <input
          type="text"
          placeholder={t("save.placeholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={disabled}
          data-testid="save-name-input"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            onSave(name || undefined);
            setName("");
            refresh();
          }}
          data-testid="save-submit-btn"
        >
          {t("save.write")}
        </button>
      </div>

      <ul className="save-list" data-testid="save-list">
        {saves.length === 0 && (
          <li className="save-empty" data-testid="save-empty">
            {t("save.empty")}
          </li>
        )}
        {saves.map((s) => (
          <li key={s.id} className="save-item" data-testid={`save-item-${s.id}`}>
            {editingId === s.id ? (
              <div className="save-edit-row">
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoFocus
                  data-testid="save-rename-input"
                />
                <button
                  type="button"
                  onClick={() => {
                    onRename(s.id, editName);
                    setEditingId(null);
                    refresh();
                  }}
                  data-testid="save-rename-confirm"
                >
                  {t("save.ok")}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  data-testid="save-rename-cancel"
                >
                  {t("save.cancel")}
                </button>
              </div>
            ) : (
              <>
                <div className="save-meta">
                  <strong className="save-title">{s.name}</strong>
                  <span className="save-sub">
                    {new Date(s.savedAt).toLocaleString()} · {t("save.moves", { count: s.moveCount })}
                  </span>
                </div>
                <div className="save-actions">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onLoad(s.id)}
                    data-testid={`save-load-${s.id}`}
                  >
                    {t("save.load")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(s.id);
                      setEditName(s.name);
                    }}
                    data-testid={`save-rename-${s.id}`}
                  >
                    {t("save.renameBtn")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(s.id);
                      refresh();
                    }}
                    data-testid={`save-delete-${s.id}`}
                  >
                    {t("save.delete")}
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
