import type { ComponentType } from 'react';
// Narrow structural descriptions of verified shipping-source signatures, not a
// replacement SDK. Full live-host typechecking remains unavailable (DECISIONS).
export type Translate = (key: string) => string;
export interface HeaderProps { readonly t: Translate }
export interface ClientContext {
  effect(callback: () => (() => void), label?: string): unknown;
  locale: {
    register(namespace: string, dictionaries: Record<string, Record<string, string>>): () => void;
    getSnapshot(): { readonly active: string };
  };
  slots: {
    inject(ownerKey: string, callback: () => unknown): unknown;
    register(options: { name: string; id: string; order: number; locale: string }, component: ComponentType<HeaderProps>): unknown;
  };
}
