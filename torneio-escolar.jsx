import { useState, useEffect, useCallback } from "react";

const COLORS = {
  navy: "#0B1F3A",
  navyLight: "#132A4D",
  line: "#26436F",
  chalk: "#F5F3EC",
  chalkDim: "#B9C4D6",
  amber: "#FFD400",
  lime: "#3E8EFF",
  clay: "#E8542B",
};

const SPORTS = ["Futsal", "Vôlei", "Basquete", "Handebol", "Queimada", "Atletismo", "Outro"];
const PROFESSOR_PIN = "1234";

const uid = () => Math.random().toString(36).slice(2, 10);

function nextPowerOf2(n) {
  let p = 1;
  while (p < Math.max(n, 1)) p *= 2;
  return p;
}

function buildBracket(teams) {
  const size = nextPowerOf2(teams.length);
  const rounds = Math.log2(size);
  const slots = [...teams];
  while (slots.length < size) slots.push(null);

  const matches = [];
  for (let i = 0; i < size / 2; i++) {
    const t1 = slots[i * 2];
    const t2 = slots[i * 2 + 1];
    let winnerId = null;
    if (t1 && !t2) winnerId = t1.id;
    if (t2 && !t1) winnerId = t2.id;
    matches.push({
      id: `0-${i}`,
      round: 0,
      slot: i,
      team1Id: t1 ? t1.id : null,
      team2Id: t2 ? t2.id : null,
      score1: null,
      score2: null,
      winnerId,
      status: winnerId ? "bye" : "pendente",
    });
  }
  for (let r = 1; r < rounds; r++) {
    const count = size / Math.pow(2, r + 1);
    for (let i = 0; i < count; i++) {
      matches.push({
        id: `${r}-${i}`,
        round: r,
        slot: i,
        team1Id: null,
        team2Id: null,
        score1: null,
        score2: null,
        winnerId: null,
        status: "aguardando",
      });
    }
  }
  return propagateByes(matches);
}

function propagateByes(matches) {
  const byRound = {};
  matches.forEach((m) => {
    byRound[m.round] = byRound[m.round] || [];
    byRound[m.round][m.slot] = m;
  });
  const rounds = Object.keys(byRound).map(Number).sort((a, b) => a - b);
  rounds.forEach((r) => {
    if (r === rounds[rounds.length - 1]) return;
    byRound[r].forEach((m, i) => {
      if (m.winnerId) {
        const next = byRound[r + 1][Math.floor(i / 2)];
        if (next) {
          if (i % 2 === 0) next.team1Id = m.winnerId;
          else next.team2Id = m.winnerId;
        }
      }
    });
  });
  byRound[rounds[rounds.length - 1] + 1 in byRound ? 0 : 0];
  matches.forEach((m) => {
    if (m.status === "pendente" && m.team1Id && m.team2Id) m.status = "pendente";
    if (m.status === "aguardando" && m.team1Id && m.team2Id) m.status = "pendente";
  });
  return matches;
}

function teamName(teams, id) {
  if (!id) return null;
  const t = teams.find((x) => x.id === id);
  return t ? t.name : "?";
}

async function loadJSON(key, fallback) {
  try {
    const res = await window.storage.get(key, true);
    return res ? JSON.parse(res.value) : fallback;
  } catch (e) {
    return fallback;
  }
}
async function saveJSON(key, value) {
  try {
    await window.storage.set(key, JSON.stringify(value), true);
  } catch (e) {
    console.error("Erro ao salvar", e);
  }
}

function PinGate({ onSuccess, onCancel }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const submit = () => {
    if (pin === PROFESSOR_PIN) onSuccess();
    else setError("PIN incorreto. Tente novamente.");
  };
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(11,31,58,0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: COLORS.navyLight,
          border: `1px solid ${COLORS.line}`,
          borderRadius: 12,
          padding: "28px 32px",
          width: 300,
          textAlign: "center",
        }}
      >
        <p style={{ color: COLORS.chalk, fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, letterSpacing: 1, margin: "0 0 4px" }}>
          Modo professor
        </p>
        <p style={{ color: COLORS.chalkDim, fontSize: 12, margin: "0 0 16px", lineHeight: 1.5 }}>
          Digite o PIN de acesso (proteção simples, não é um sistema de login seguro).
        </p>
        <input
          type="password"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          autoFocus
          style={{
            width: "100%",
            boxSizing: "border-box",
            background: COLORS.navy,
            border: `1px solid ${COLORS.line}`,
            borderRadius: 6,
            padding: "8px 10px",
            color: COLORS.chalk,
            fontSize: 16,
            letterSpacing: 4,
            textAlign: "center",
            marginBottom: 8,
          }}
        />
        {error && <p style={{ color: COLORS.clay, fontSize: 12, margin: "0 0 8px" }}>{error}</p>}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button
            onClick={onCancel}
            style={{
              flex: 1,
              padding: "8px 0",
              borderRadius: 6,
              border: `1px solid ${COLORS.line}`,
              background: "transparent",
              color: COLORS.chalkDim,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            onClick={submit}
            style={{
              flex: 1,
              padding: "8px 0",
              borderRadius: 6,
              border: "none",
              background: COLORS.amber,
              color: COLORS.navy,
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Entrar
          </button>
        </div>
      </div>
    </div>
  );
}

function TopBar({ isProfessor, onToggleProfessor, onHome }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "14px 20px",
        borderBottom: `1px solid ${COLORS.line}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, cursor: "pointer" }} onClick={onHome}>
        <span
          style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: 26,
            letterSpacing: 1,
            color: COLORS.chalk,
          }}
        >
          INTER-SPORTS
        </span>
        <span style={{ fontSize: 11, color: COLORS.amber, fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1 }}>
          torneios escolares
        </span>
      </div>
      <button
        onClick={onToggleProfessor}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "6px 14px",
          borderRadius: 999,
          border: `1px solid ${isProfessor ? COLORS.lime : COLORS.line}`,
          background: isProfessor ? "rgba(196,241,53,0.12)" : "transparent",
          color: isProfessor ? COLORS.lime : COLORS.chalkDim,
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: 0.5,
          cursor: "pointer",
        }}
      >
        {isProfessor ? "MODO PROFESSOR" : "MODO VISITANTE"}
      </button>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    andamento: { label: "Em andamento", color: COLORS.amber },
    finalizado: { label: "Finalizado", color: COLORS.chalkDim },
    inscricoes: { label: "Inscrições abertas", color: COLORS.lime },
  };
  const s = map[status] || map.inscricoes;
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 0.5,
        color: s.color,
        border: `1px solid ${s.color}`,
        borderRadius: 999,
        padding: "2px 10px",
      }}
    >
      {s.label.toUpperCase()}
    </span>
  );
}

function HomeView({ tournaments, isProfessor, onOpen, onCreate }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [sport, setSport] = useState(SPORTS[0]);

  const submit = () => {
    if (!name.trim()) return;
    onCreate(name.trim(), sport);
    setName("");
    setShowForm(false);
  };

  const active = tournaments.filter((t) => t.status !== "finalizado");
  const past = tournaments.filter((t) => t.status === "finalizado");

  return (
    <div style={{ padding: "24px 20px 60px", maxWidth: 720, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 34, letterSpacing: 1, color: COLORS.chalk, margin: 0 }}>
            Torneios da escola
          </h1>
          <p style={{ color: COLORS.chalkDim, fontSize: 13, margin: "4px 0 0" }}>
            Acompanhe chaveamentos e placares em tempo real.
          </p>
        </div>
        {isProfessor && (
          <button
            onClick={() => setShowForm((v) => !v)}
            style={{
              padding: "10px 16px",
              borderRadius: 8,
              border: "none",
              background: COLORS.lime,
              color: COLORS.navy,
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            + Novo torneio
          </button>
        )}
      </div>

      {showForm && (
        <div
          style={{
            background: COLORS.navyLight,
            border: `1px solid ${COLORS.line}`,
            borderRadius: 10,
            padding: 16,
            marginBottom: 24,
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            placeholder="Nome do torneio (ex: Interclasse 2026)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              flex: "1 1 220px",
              background: COLORS.navy,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 6,
              padding: "9px 12px",
              color: COLORS.chalk,
              fontSize: 13,
            }}
          />
          <select
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            style={{
              background: COLORS.navy,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 6,
              padding: "9px 12px",
              color: COLORS.chalk,
              fontSize: 13,
            }}
          >
            {SPORTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={submit}
            style={{
              padding: "9px 18px",
              borderRadius: 6,
              border: "none",
              background: COLORS.amber,
              color: COLORS.navy,
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Criar
          </button>
        </div>
      )}

      {tournaments.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 0", color: COLORS.chalkDim }}>
          <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: COLORS.chalk }}>Nenhum torneio ainda</p>
          <p style={{ fontSize: 13 }}>
            {isProfessor ? "Crie o primeiro torneio para começar." : "Volte em breve para ver os torneios da escola."}
          </p>
        </div>
      )}

      {active.length > 0 && (
        <>
          <p style={{ fontSize: 12, color: COLORS.chalkDim, letterSpacing: 1, margin: "0 0 10px" }}>ATIVOS</p>
          <div style={{ display: "grid", gap: 10, marginBottom: 28 }}>
            {active.map((t) => (
              <TournamentCard key={t.id} t={t} onOpen={onOpen} />
            ))}
          </div>
        </>
      )}

      {past.length > 0 && (
        <>
          <p style={{ fontSize: 12, color: COLORS.chalkDim, letterSpacing: 1, margin: "0 0 10px" }}>HISTÓRICO</p>
          <div style={{ display: "grid", gap: 10 }}>
            {past.map((t) => (
              <TournamentCard key={t.id} t={t} onOpen={onOpen} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TournamentCard({ t, onOpen }) {
  return (
    <div
      onClick={() => onOpen(t.id)}
      style={{
        background: COLORS.navyLight,
        border: `1px solid ${COLORS.line}`,
        borderRadius: 10,
        padding: "14px 18px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      <div>
        <p style={{ margin: 0, color: COLORS.chalk, fontFamily: "'Bebas Neue', sans-serif", fontSize: 19, letterSpacing: 0.5 }}>
          {t.name}
        </p>
        <p style={{ margin: "2px 0 0", color: COLORS.chalkDim, fontSize: 12 }}>
          {t.sport} • {t.teamCount || 0} times
        </p>
      </div>
      <StatusPill status={t.status} />
    </div>
  );
}

function TeamsPanel({ tournament, isProfessor, onAddTeam, onRemoveTeam, onGenerateBracket }) {
  const [name, setName] = useState("");
  const add = () => {
    if (!name.trim()) return;
    onAddTeam(name.trim());
    setName("");
  };
  return (
    <div>
      {isProfessor && !tournament.bracketGenerated && (
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <input
            placeholder="Nome do time"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            style={{
              flex: 1,
              background: COLORS.navy,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 6,
              padding: "9px 12px",
              color: COLORS.chalk,
              fontSize: 13,
            }}
          />
          <button
            onClick={add}
            style={{
              padding: "9px 16px",
              borderRadius: 6,
              border: "none",
              background: COLORS.amber,
              color: COLORS.navy,
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Adicionar
          </button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8, marginBottom: 20 }}>
        {tournament.teams.map((team, i) => (
          <div
            key={team.id}
            style={{
              background: COLORS.navyLight,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 8,
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span style={{ color: COLORS.chalk, fontSize: 13 }}>
              <span style={{ color: COLORS.amber, fontFamily: "'JetBrains Mono', monospace", marginRight: 6 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              {team.name}
            </span>
            {isProfessor && !tournament.bracketGenerated && (
              <button
                onClick={() => onRemoveTeam(team.id)}
                style={{ background: "none", border: "none", color: COLORS.clay, cursor: "pointer", fontSize: 13 }}
                aria-label={`Remover ${team.name}`}
              >
                ×
              </button>
            )}
          </div>
        ))}
        {tournament.teams.length === 0 && (
          <p style={{ color: COLORS.chalkDim, fontSize: 13 }}>Nenhum time cadastrado ainda.</p>
        )}
      </div>

      {isProfessor && !tournament.bracketGenerated && (
        <button
          disabled={tournament.teams.length < 2}
          onClick={onGenerateBracket}
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            border: "none",
            background: tournament.teams.length < 2 ? COLORS.line : COLORS.lime,
            color: tournament.teams.length < 2 ? COLORS.chalkDim : COLORS.navy,
            fontWeight: 700,
            fontSize: 13,
            cursor: tournament.teams.length < 2 ? "not-allowed" : "pointer",
          }}
        >
          Gerar chaveamento ({tournament.teams.length} times)
        </button>
      )}
      {tournament.bracketGenerated && (
        <p style={{ color: COLORS.chalkDim, fontSize: 12 }}>
          Chaveamento já gerado. Para alterar os times, crie um novo torneio.
        </p>
      )}
    </div>
  );
}

function MatchCard({ match, teams, isProfessor, onSave }) {
  const [s1, setS1] = useState(match.score1 ?? "");
  const [s2, setS2] = useState(match.score2 ?? "");
  const t1 = teamName(teams, match.team1Id);
  const t2 = teamName(teams, match.team2Id);
  const ready = match.team1Id && match.team2Id;
  const decided = !!match.winnerId;

  const save = () => {
    if (s1 === "" || s2 === "" || s1 === s2) return;
    onSave(match.id, Number(s1), Number(s2));
  };

  return (
    <div
      style={{
        background: COLORS.navyLight,
        border: `1px solid ${decided ? COLORS.lime + "55" : COLORS.line}`,
        borderRadius: 8,
        padding: "10px 12px",
        width: 210,
        flexShrink: 0,
      }}
    >
      {[
        { name: t1, id: match.team1Id, score: match.score1 },
        { name: t2, id: match.team2Id, score: match.score2 },
      ].map((row, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "4px 0",
            color: row.id && row.id === match.winnerId ? COLORS.lime : COLORS.chalk,
            fontWeight: row.id && row.id === match.winnerId ? 700 : 400,
            fontSize: 13,
          }}
        >
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {row.name || (match.status === "bye" ? "" : "A definir")}
          </span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14 }}>
            {row.score !== null && row.score !== undefined ? row.score : ""}
          </span>
        </div>
      ))}
      {isProfessor && ready && !decided && (
        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
          <input
            type="number"
            min="0"
            value={s1}
            onChange={(e) => setS1(e.target.value)}
            style={{
              width: "100%",
              background: COLORS.navy,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 4,
              padding: "4px 6px",
              color: COLORS.chalk,
              fontSize: 12,
            }}
          />
          <input
            type="number"
            min="0"
            value={s2}
            onChange={(e) => setS2(e.target.value)}
            style={{
              width: "100%",
              background: COLORS.navy,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 4,
              padding: "4px 6px",
              color: COLORS.chalk,
              fontSize: 12,
            }}
          />
          <button
            onClick={save}
            style={{
              background: COLORS.amber,
              border: "none",
              borderRadius: 4,
              padding: "4px 8px",
              color: COLORS.navy,
              fontWeight: 700,
              fontSize: 11,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}

function BracketView({ tournament, isProfessor, onSaveScore }) {
  const rounds = {};
  tournament.matches.forEach((m) => {
    rounds[m.round] = rounds[m.round] || [];
    rounds[m.round].push(m);
  });
  const roundKeys = Object.keys(rounds).map(Number).sort((a, b) => a - b);
  const roundLabel = (r, total) => {
    const remaining = total - r;
    if (remaining === 1) return "Final";
    if (remaining === 2) return "Semifinal";
    if (remaining === 3) return "Quartas";
    return `Rodada ${r + 1}`;
  };

  return (
    <div style={{ display: "flex", gap: 28, overflowX: "auto", paddingBottom: 12 }}>
      {roundKeys.map((r) => (
        <div key={r} style={{ display: "flex", flexDirection: "column", gap: 16, justifyContent: "center" }}>
          <p style={{ color: COLORS.amber, fontSize: 11, letterSpacing: 1, margin: "0 0 4px", textAlign: "center" }}>
            {roundLabel(r, roundKeys.length).toUpperCase()}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 24, flex: 1, justifyContent: "space-around" }}>
            {rounds[r]
              .sort((a, b) => a.slot - b.slot)
              .map((m) => (
                <MatchCard key={m.id} match={m} teams={tournament.teams} isProfessor={isProfessor} onSave={onSaveScore} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function TournamentView({ tournament, isProfessor, onBack, onUpdate }) {
  const [tab, setTab] = useState(tournament.bracketGenerated ? "chaveamento" : "times");

  const addTeam = (name) => {
    const t = { ...tournament, teams: [...tournament.teams, { id: uid(), name }] };
    onUpdate(t);
  };
  const removeTeam = (id) => {
    const t = { ...tournament, teams: tournament.teams.filter((tm) => tm.id !== id) };
    onUpdate(t);
  };
  const generateBracket = () => {
    const matches = buildBracket(tournament.teams);
    const t = { ...tournament, matches, bracketGenerated: true, status: "andamento" };
    onUpdate(t);
    setTab("chaveamento");
  };
  const saveScore = (matchId, s1, s2) => {
    const matches = tournament.matches.map((m) => ({ ...m }));
    const m = matches.find((x) => x.id === matchId);
    m.score1 = s1;
    m.score2 = s2;
    m.winnerId = s1 > s2 ? m.team1Id : m.team2Id;
    m.status = "finalizado";
    const updated = propagateByes(matches);
    const lastRound = Math.max(...updated.map((x) => x.round));
    const finalMatch = updated.find((x) => x.round === lastRound);
    const isFinished = finalMatch && !!finalMatch.winnerId;
    onUpdate({ ...tournament, matches: updated, status: isFinished ? "finalizado" : "andamento" });
  };

  const tabs = [
    { id: "times", label: "Times" },
    { id: "chaveamento", label: "Chaveamento" },
  ];

  return (
    <div style={{ padding: "20px 20px 60px", maxWidth: 900, margin: "0 auto" }}>
      <button
        onClick={onBack}
        style={{ background: "none", border: "none", color: COLORS.chalkDim, fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 14 }}
      >
        ← todos os torneios
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
        <div>
          <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 30, letterSpacing: 1, color: COLORS.chalk, margin: 0 }}>
            {tournament.name}
          </h1>
          <p style={{ color: COLORS.chalkDim, fontSize: 13, margin: "4px 0 0" }}>{tournament.sport}</p>
        </div>
        <StatusPill status={tournament.status} />
      </div>

      <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${COLORS.line}`, marginBottom: 20 }}>
        {tabs.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            style={{
              padding: "8px 16px",
              background: "none",
              border: "none",
              borderBottom: tab === tb.id ? `2px solid ${COLORS.amber}` : "2px solid transparent",
              color: tab === tb.id ? COLORS.chalk : COLORS.chalkDim,
              fontSize: 13,
              fontWeight: tab === tb.id ? 700 : 400,
              cursor: "pointer",
            }}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {tab === "times" && (
        <TeamsPanel
          tournament={tournament}
          isProfessor={isProfessor}
          onAddTeam={addTeam}
          onRemoveTeam={removeTeam}
          onGenerateBracket={generateBracket}
        />
      )}
      {tab === "chaveamento" &&
        (tournament.bracketGenerated ? (
          <BracketView tournament={tournament} isProfessor={isProfessor} onSaveScore={saveScore} />
        ) : (
          <p style={{ color: COLORS.chalkDim, fontSize: 13 }}>Cadastre os times e gere o chaveamento para começar.</p>
        ))}
    </div>
  );
}

export default function App() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [isProfessor, setIsProfessor] = useState(false);
  const [showPin, setShowPin] = useState(false);

  useEffect(() => {
    (async () => {
      const list = await loadJSON("tournaments-list", []);
      setTournaments(list);
      setLoading(false);
    })();
  }, []);

  const openTournament = useCallback(async (id) => {
    const t = await loadJSON(`tournament-${id}`, null);
    setSelected(t);
    setSelectedId(id);
  }, []);

  const backHome = async () => {
    const list = await loadJSON("tournaments-list", []);
    setTournaments(list);
    setSelectedId(null);
    setSelected(null);
  };

  const createTournament = async (name, sport) => {
    const id = uid();
    const t = {
      id,
      name,
      sport,
      teams: [],
      matches: [],
      bracketGenerated: false,
      status: "inscricoes",
      createdAt: Date.now(),
    };
    const list = [...tournaments, { id, name, sport, status: t.status, teamCount: 0 }];
    setTournaments(list);
    await saveJSON("tournaments-list", list);
    await saveJSON(`tournament-${id}`, t);
    openTournament(id);
  };

  const updateTournament = async (t) => {
    setSelected(t);
    await saveJSON(`tournament-${t.id}`, t);
    const list = tournaments.map((x) =>
      x.id === t.id ? { ...x, status: t.status, teamCount: t.teams.length, name: t.name, sport: t.sport } : x
    );
    setTournaments(list);
    await saveJSON("tournaments-list", list);
  };

  const toggleProfessor = () => {
    if (isProfessor) setIsProfessor(false);
    else setShowPin(true);
  };

  return (
    <div style={{ position: "relative", background: COLORS.navy, minHeight: 500, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap');
        input::placeholder { color: #7C8AA3; }
        select option { background: ${COLORS.navy}; }
      `}</style>

      {showPin && (
        <PinGate
          onSuccess={() => {
            setIsProfessor(true);
            setShowPin(false);
          }}
          onCancel={() => setShowPin(false)}
        />
      )}

      <TopBar isProfessor={isProfessor} onToggleProfessor={toggleProfessor} onHome={backHome} />

      {loading ? (
        <p style={{ color: COLORS.chalkDim, textAlign: "center", padding: 40 }}>Carregando...</p>
      ) : selected ? (
        <TournamentView tournament={selected} isProfessor={isProfessor} onBack={backHome} onUpdate={updateTournament} />
      ) : (
        <HomeView tournaments={tournaments} isProfessor={isProfessor} onOpen={openTournament} onCreate={createTournament} />
      )}

      <p
        style={{
          textAlign: "center",
          color: COLORS.chalkDim,
          fontSize: 11,
          letterSpacing: 0.5,
          padding: "20px 0",
          margin: 0,
        }}
      >
        criado por: andre alexandre
      </p>
    </div>
  );
}
