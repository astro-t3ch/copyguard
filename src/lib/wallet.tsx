'use client'

import {
  createContext, useContext, useState,
  useCallback, useEffect, type ReactNode,
} from 'react'
import { connectMetaMask, checkAndSwitchNetwork, GENLAYER_CHAIN_ID_HEX, getDemoAccount } from '@/lib/contract'

export type GenLayerAccount = { address: string; isExternal?: boolean } | ReturnType<typeof getDemoAccount>

interface WalletState {
  account:         GenLayerAccount | null
  address:         string | null
  isConnected:     boolean
  isConnecting:    boolean
  isWrongNetwork:  boolean
  connect:         () => Promise<void>
  disconnect:      () => void
  shortAddress:    string
}

const WalletContext = createContext<WalletState | null>(null)

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account,      setAccount]      = useState<GenLayerAccount | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [chainId,      setChainId]      = useState<string | null>(null)

  // Silently restore existing MetaMask session on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !(window as any).ethereum) return
    const eth = (window as any).ethereum

    const restore = async () => {
      try {
        const accounts = await eth.request({ method: 'eth_accounts' })
        if (accounts?.[0]) {
          setAccount({ address: accounts[0], isExternal: true })
          const cid = await eth.request({ method: 'eth_chainId' })
          setChainId(cid as string)
        }
      } catch { /* silent */ }
    }
    restore()

    const onAccountsChanged = (accounts: any) => {
      setAccount(accounts?.[0] ? { address: accounts[0], isExternal: true } : null)
    }
    const onChainChanged = (cid: any) => setChainId(cid)

    eth.on('accountsChanged', onAccountsChanged)
    eth.on('chainChanged', onChainChanged)
    return () => {
      eth.removeListener('accountsChanged', onAccountsChanged)
      eth.removeListener('chainChanged', onChainChanged)
    }
  }, [])

  const connect = useCallback(async () => {
    setIsConnecting(true)
    try {
      const acc = await connectMetaMask()
      if (acc) {
        setAccount(acc)
        if (typeof window !== 'undefined' && (window as any).ethereum) {
          const cid = await (window as any).ethereum.request({ method: 'eth_chainId' })
          setChainId(cid as string)
        }
      }
    } catch (e) {
      console.error('Wallet connect error:', e)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    setAccount(null)
    setChainId(null)
  }, [])

  const address = account ? (account as any).address ?? null : null
  const shortAddress = address
    ? `${address.slice(0, 6)}…${address.slice(-4)}`
    : ''
  const isWrongNetwork =
    !!chainId && chainId.toLowerCase() !== GENLAYER_CHAIN_ID_HEX.toLowerCase()

  return (
    <WalletContext.Provider value={{
      account, address, isConnected: !!account,
      isConnecting, isWrongNetwork,
      connect, disconnect, shortAddress,
    }}>
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet() {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be inside WalletProvider')
  return ctx
}
