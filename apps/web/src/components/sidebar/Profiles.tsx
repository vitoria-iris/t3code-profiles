import { useState } from "react";
import { Pencil, Plus } from "lucide-react";

type Profile = { name: string; keys: string[] };
const storage = "profiles.v1";
function read(): Profile[] {
  try {
    const data = JSON.parse(localStorage.getItem(storage) ?? "[]");
    return data.filter(
      (p: Profile) =>
        typeof p?.name === "string" &&
        Array.isArray(p.keys) &&
        p.keys.every((k) => typeof k === "string"),
    );
  } catch {
    return [];
  }
}

export function Profiles({
  groups,
  keys,
  apply,
}: {
  groups: readonly { projectKey: string; displayName: string }[];
  keys: readonly string[];
  apply: (keys: readonly string[]) => void;
}) {
  const [profiles, setProfiles] = useState(read);
  const [draft, edit] = useState<(Profile & { index: number }) | null>(null);
  const [error, fail] = useState(false);
  const current = profiles.findIndex(
    (p) => p.keys.length === keys.length && p.keys.every((k) => keys.includes(k)),
  );
  function save(next: Profile[], selection: string[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      fail(true);
      return;
    }
    setProfiles(next);
    apply(selection);
    edit(null);
    fail(false);
  }
  const name = draft?.name.trim() ?? "";
  const duplicate =
    draft &&
    profiles.some(
      (p, i) =>
        i !== draft.index &&
        (p.name.toLowerCase() === name.toLowerCase() ||
          (p.keys.length === draft.keys.length && p.keys.every((k) => draft.keys.includes(k)))),
    );
  return (
    <div
      className="mx-2 my-1 text-xs"
      style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
    >
      <div className="flex items-center gap-2">
        <select
          aria-label="Perfil"
          className="min-w-0 flex-1 rounded-md bg-muted px-2 py-1.5"
          value={keys.length ? current : -2}
          onChange={(e) => {
            edit(null);
            apply(profiles[Number(e.target.value)]?.keys ?? []);
          }}
        >
          <option value={-2}>Todos os projetos</option>
          {current < 0 && keys.length > 0 && (
            <option disabled value={-1}>
              Seleção personalizada
            </option>
          )}
          {profiles.map((p, i) => (
            <option key={p.name} value={i}>
              {p.name}
            </option>
          ))}
        </select>
        {current >= 0 && (
          <button
            title="Editar perfil"
            onClick={() => edit({ ...profiles[current]!, index: current })}
          >
            <Pencil size={14} />
          </button>
        )}
        <button title="Novo perfil" onClick={() => edit({ index: -1, name: "", keys: [...keys] })}>
          <Plus size={16} />
        </button>
      </div>
      {draft && (
        <form
          className="mt-2 grid gap-2 rounded-lg border p-2"
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") edit(null);
          }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!name || !draft.keys.length || duplicate) return;
            const next = [...profiles];
            next[draft.index < 0 ? next.length : draft.index] = { name, keys: draft.keys };
            save(next, draft.keys);
          }}
        >
          <input
            autoFocus
            placeholder="Nome do perfil"
            aria-label="Nome do perfil"
            className="w-full rounded bg-muted p-1.5"
            value={draft.name}
            onChange={(e) => edit({ ...draft, name: e.target.value })}
          />
          <div className="max-h-44 overflow-auto">
            {groups.length === 0 && "Adicione um projeto para começar."}
            {groups.map(({ projectKey: k, displayName }) => (
              <label key={k} className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  checked={draft.keys.includes(k)}
                  onChange={(e) =>
                    edit({
                      ...draft,
                      keys: e.target.checked
                        ? [...draft.keys, k]
                        : draft.keys.filter((x) => x !== k),
                    })
                  }
                />
                <span className="truncate">{displayName}</span>
              </label>
            ))}
          </div>
          {duplicate && "Já existe um perfil com esse nome ou seleção."}
          {error && "Não foi possível salvar neste dispositivo."}
          <div className="flex items-center gap-2">
            {draft.index >= 0 && (
              <button
                type="button"
                className="text-destructive"
                onClick={() =>
                  save(
                    profiles.filter((_, i) => i !== draft.index),
                    [],
                  )
                }
              >
                Excluir
              </button>
            )}
            <button type="button" className="ml-auto" onClick={() => edit(null)}>
              Cancelar
            </button>
            <button
              disabled={!name || !draft.keys.length || !!duplicate}
              className="rounded bg-primary px-2 py-1 text-primary-foreground disabled:opacity-40"
            >
              Salvar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
