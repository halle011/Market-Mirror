'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import bs58 from 'bs58';
import s from './WalletSignIn.module.css';

export function shortAddress(a: string) {
  return `${a.slice(0, 4)}…${a.slice(-4)}`;
}

type Props = {
  /** the wallet the server session is signed in with, or null */
  wallet: string | null;
  variant?: 'nav' | 'cta';
  onSignedIn?: (address: string) => void;
};

/**
 * Connect → sign a plain message → server verifies the ed25519 signature and sets the session cookie.
 * No transaction is ever requested.
 */
export function WalletSignIn({ wallet, variant = 'nav', onSignedIn }: Props) {
  const { publicKey, signMessage, connected, connecting, disconnect } = useWallet();
  const { setVisible, visible } = useWalletModal();
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'waiting' | 'signing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const wantSignIn = useRef(false);

  const signIn = useCallback(async () => {
    if (!publicKey) return;
    if (!signMessage) {
      setError("This wallet can't sign messages. Try Phantom, Solflare or Backpack.");
      setState('idle');
      return;
    }
    setState('signing');
    setError(null);
    try {
      const address = publicKey.toBase58();
      const n = await fetch('/api/auth/nonce', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address }),
      });
      const nb = await n.json().catch(() => ({}));
      if (!n.ok) throw new Error(nb.error ?? 'Could not start sign-in.');
      const sig = await signMessage(new TextEncoder().encode(nb.message as string));
      const v = await fetch('/api/auth/verify', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address, signature: bs58.encode(sig) }),
      });
      const vb = await v.json().catch(() => ({}));
      if (!v.ok) throw new Error(vb.error ?? 'Sign-in failed.');
      setState('idle');
      onSignedIn?.(address);
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Sign-in failed.';
      setError(/reject|denied|cancel/i.test(msg) ? 'You cancelled the signature. Nothing was signed.' : msg);
      setState('idle');
    }
  }, [publicKey, signMessage, onSignedIn, router]);

  // after the user picks a wallet in the modal, continue straight to signing
  useEffect(() => {
    if (wantSignIn.current && connected && publicKey) {
      wantSignIn.current = false;
      void signIn();
    }
  }, [connected, publicKey, signIn]);

  // modal closed without choosing a wallet
  useEffect(() => {
    if (state === 'waiting' && !visible && !connecting && !connected) {
      wantSignIn.current = false;
      setState('idle');
    }
  }, [state, visible, connecting, connected]);

  const start = () => {
    setError(null);
    if (connected && publicKey) {
      void signIn();
    } else {
      wantSignIn.current = true;
      setState('waiting');
      setVisible(true);
    }
  };

  const signOut = async () => {
    setMenu(false);
    await fetch('/api/auth/logout', { method: 'POST' });
    await disconnect().catch(() => undefined);
    router.refresh();
  };

  if (wallet) {
    return (
      <div className={s.wrap}>
        <button type="button" className="wallet" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label={`Signed in as ${wallet}`}>
          {shortAddress(wallet)}
          <span className="avatar" />
        </button>
        {menu && (
          <div className={`${s.menu} glass`}>
            <div className="src">SIGNED IN · SOLANA</div>
            <button type="button" className={s.menuItem} onClick={signOut}>Sign out</button>
          </div>
        )}
      </div>
    );
  }

  const busy = state !== 'idle';
  const label = state === 'signing' ? 'Check your wallet…' : state === 'waiting' ? 'Choose a wallet…' : variant === 'nav' ? 'Connect wallet' : 'Connect & sign in';

  return (
    <div className={variant === 'cta' ? s.ctaWrap : s.wrap}>
      <button
        type="button"
        className={variant === 'cta' ? `btn ${s.holoBtn}` : `btn btn-ghost ${s.navBtn}`}
        onClick={start}
        disabled={busy}
      >
        {label}
      </button>
      {error && <p className={s.error} role="alert">{error}</p>}
    </div>
  );
}
