'use client';

import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import './wallet-modal.css';

// Phantom, Solflare, Backpack etc. register themselves via the Wallet Standard, so no adapter list is needed.
// We only sign messages (never transactions), so the public RPC endpoint is enough.
const ENDPOINT = 'https://api.mainnet-beta.solana.com';

export function WalletProviders({ children }: { children: React.ReactNode }) {
  return (
    <ConnectionProvider endpoint={ENDPOINT}>
      <WalletProvider wallets={[]} autoConnect onError={(e) => console.warn('[wallet]', e.message)}>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
