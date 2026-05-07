// ╔════════════════════════════════════════════════════════════════════╗
// ║  TravelFlow — EntryPage.jsx                                       ║
// ║  Page d'entrée : code voyage (6 char) + PIN (4-6 chiffres)        ║
// ║  Remplace la page de login email.                                 ║
// ╚════════════════════════════════════════════════════════════════════╝

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { KeyRound, ArrowRight, Plus } from 'lucide-react';

export default function EntryPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('join'); // 'join' | 'create'

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background:
          'radial-gradient(ellipse at 50% 0%, rgba(0,122,255,.08) 0%, transparent 50%), #070d1a',
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: 46, marginBottom: 10 }}>✈️</div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#f0f2f5' }}>
            TravelFlow
          </h1>
          <p
            style={{
              color: 'rgba(255,255,255,.4)',
              fontSize: 13,
              marginTop: 6,
            }}
          >
            Vos réservations, votre itinéraire, vos documents — au même endroit.
          </p>
        </div>

        {/* Onglets */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            background: 'rgba(255,255,255,.04)',
            padding: 4,
            borderRadius: 14,
            marginBottom: 18,
            border: '0.5px solid rgba(255,255,255,.08)',
          }}
        >
          <TabBtn active={tab === 'join'} onClick={() => setTab('join')}>
            <KeyRound size={14} /> Rejoindre
          </TabBtn>
          <TabBtn active={tab === 'create'} onClick={() => setTab('create')}>
            <Plus size={14} /> Créer
          </TabBtn>
        </div>

        {tab === 'join' && (
          <JoinForm onJoined={(id) => navigate(`/trip/${id}`)} />
        )}
        {tab === 'create' && (
          <CreateForm onCreated={(id) => navigate(`/trip/${id}`)} />
        )}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────
// FORMULAIRE : Rejoindre
// ───────────────────────────────────────────────────────────────────
function JoinForm({ onJoined }) {
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);

    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 4) {
      setErr('Code trop court.');
      setBusy(false);
      return;
    }

    const { data, error } = await supabase.rpc('verify_trip_access', {
      p_code: cleanCode,
      p_pin: pin.trim(),
    });

    setBusy(false);
    if (error) {
      const msg = error.message || '';
      if (msg.includes('CODE_INVALID'))
        setErr("Ce code de voyage n'existe pas.");
      else if (msg.includes('PIN_LOCKED'))
        setErr('Trop de tentatives. Réessayez dans 15 minutes.');
      else if (msg.includes('PIN_INVALID')) setErr('PIN incorrect.');
      else setErr('Erreur : ' + msg);
      return;
    }
    onJoined(data); // data = trip_id
  }

  return (
    <form
      onSubmit={submit}
      className="glass"
      style={{ padding: 24, borderRadius: 18 }}
    >
      <Field label="Code du voyage">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="XK7P2M"
          maxLength={8}
          autoFocus
          style={{
            letterSpacing: 6,
            fontWeight: 700,
            fontSize: 20,
            textAlign: 'center',
            fontFamily: 'monospace',
            textTransform: 'uppercase',
          }}
        />
      </Field>

      <Field
        label="Code PIN"
        hint="4 à 6 chiffres définis par le créateur du voyage"
      >
        <input
          value={pin}
          onChange={(e) =>
            setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
          }
          placeholder="••••"
          inputMode="numeric"
          autoComplete="off"
          style={{
            letterSpacing: 10,
            fontWeight: 700,
            fontSize: 22,
            textAlign: 'center',
            fontFamily: 'monospace',
          }}
        />
      </Field>

      {err && <ErrorBox>{err}</ErrorBox>}

      <PrimaryBtn disabled={busy}>
        {busy ? (
          'Vérification…'
        ) : (
          <>
            Accéder au voyage <ArrowRight size={15} />
          </>
        )}
      </PrimaryBtn>
    </form>
  );
}

// ───────────────────────────────────────────────────────────────────
// FORMULAIRE : Créer
// ───────────────────────────────────────────────────────────────────
function CreateForm({ onCreated }) {
  const [form, setForm] = useState({
    name: '',
    emoji: '✈️',
    destination: '',
    start_date: '',
    end_date: '',
    pin: '',
    pin2: '',
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setPin = (k) => (e) =>
    setForm((f) => ({
      ...f,
      [k]: e.target.value.replace(/\D/g, '').slice(0, 6),
    }));

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr('');

    if (!form.name.trim()) return setErr('Le nom du voyage est requis.');
    if (form.pin && form.pin.length < 4)
      return setErr('Le PIN doit faire au moins 4 chiffres.');
    if (form.pin !== form.pin2)
      return setErr('Les deux PIN ne correspondent pas.');

    setBusy(true);
    const { data, error } = await supabase.rpc('create_trip_with_pin', {
      p_name: form.name.trim(),
      p_emoji: form.emoji || '✈️',
      p_destination: form.destination,
      p_start_date: form.start_date || null,
      p_end_date: form.end_date || null,
      p_pin: form.pin || null,
    });
    setBusy(false);
    if (error) {
      setErr('Erreur : ' + error.message);
      return;
    }
    onCreated(data);
  }

  return (
    <form
      onSubmit={submit}
      className="glass"
      style={{ padding: 24, borderRadius: 18 }}
    >
      <div
        style={{ display: 'grid', gridTemplateColumns: '72px 1fr', gap: 10 }}
      >
        <Field label="Emoji">
          <input
            value={form.emoji}
            onChange={set('emoji')}
            style={{ textAlign: 'center', fontSize: 24, padding: '8px 4px' }}
          />
        </Field>
        <Field label="Nom du voyage *">
          <input
            value={form.name}
            onChange={set('name')}
            placeholder="Ex: Roadtrip Italie 2026"
            autoFocus
          />
        </Field>
      </div>

      <Field label="Destination" hint="Optionnel">
        <input
          value={form.destination}
          onChange={set('destination')}
          placeholder="Ex: Paris → Milan → Turin"
        />
      </Field>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Field label="🗓 Départ">
          <input
            type="date"
            value={form.start_date}
            onChange={set('start_date')}
          />
        </Field>
        <Field label="🗓 Retour">
          <input type="date" value={form.end_date} onChange={set('end_date')} />
        </Field>
      </div>

      <div
        style={{
          marginTop: 8,
          padding: 14,
          borderRadius: 12,
          background: 'rgba(0,122,255,.06)',
          border: '0.5px solid rgba(0,122,255,.18)',
        }}
      >
        <p
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: '#4da3ff',
            marginBottom: 8,
          }}
        >
          🔒 Code PIN d'accès (recommandé)
        </p>
        <p
          style={{
            fontSize: 11,
            color: 'rgba(255,255,255,.4)',
            marginBottom: 12,
            lineHeight: 1.5,
          }}
        >
          Ce PIN sera demandé en plus du code voyage pour accéder. Vous pouvez
          le partager avec vos proches.
        </p>
        <div
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}
        >
          <Field label="PIN (4-6 chiffres)">
            <input
              value={form.pin}
              onChange={setPin('pin')}
              placeholder="••••"
              inputMode="numeric"
              style={{
                letterSpacing: 6,
                fontFamily: 'monospace',
                textAlign: 'center',
                fontSize: 18,
              }}
            />
          </Field>
          <Field label="Confirmer">
            <input
              value={form.pin2}
              onChange={setPin('pin2')}
              placeholder="••••"
              inputMode="numeric"
              style={{
                letterSpacing: 6,
                fontFamily: 'monospace',
                textAlign: 'center',
                fontSize: 18,
              }}
            />
          </Field>
        </div>
      </div>

      {err && <ErrorBox>{err}</ErrorBox>}

      <PrimaryBtn disabled={busy}>
        {busy ? (
          'Création…'
        ) : (
          <>
            Créer le voyage <ArrowRight size={15} />
          </>
        )}
      </PrimaryBtn>
    </form>
  );
}

// ───────────────────────────────────────────────────────────────────
// PETITS COMPOSANTS
// ───────────────────────────────────────────────────────────────────
function TabBtn({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        padding: '9px 12px',
        borderRadius: 10,
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: 600,
        background: active ? 'rgba(0,122,255,.18)' : 'transparent',
        color: active ? '#4da3ff' : 'rgba(255,255,255,.45)',
        transition: 'all .18s',
      }}
    >
      {children}
    </button>
  );
}

function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <p
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'rgba(255,255,255,.5)',
          marginBottom: 6,
        }}
      >
        {label}
      </p>
      {children}
      {hint && (
        <p
          style={{ fontSize: 11, color: 'rgba(255,255,255,.3)', marginTop: 4 }}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

function ErrorBox({ children }) {
  return (
    <div
      style={{
        marginTop: 10,
        marginBottom: 6,
        padding: '9px 12px',
        borderRadius: 10,
        background: 'rgba(255,69,58,.1)',
        border: '0.5px solid rgba(255,69,58,.25)',
        color: '#ff6b63',
        fontSize: 13,
      }}
    >
      ⚠ {children}
    </div>
  );
}

function PrimaryBtn({ children, disabled }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      style={{
        marginTop: 10,
        width: '100%',
        padding: '13px 16px',
        borderRadius: 12,
        background: disabled ? 'rgba(0,122,255,.4)' : 'rgba(0,122,255,.88)',
        border: 'none',
        color: '#fff',
        fontFamily: 'inherit',
        fontSize: 14,
        fontWeight: 600,
        cursor: disabled ? 'wait' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: 'opacity .15s',
      }}
    >
      {children}
    </button>
  );
}
