'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Upload, X, Image as ImageIcon, PlusCircle, Trash2, Plus,
  Rocket, Check, ChevronRight, ChevronLeft, AlertCircle,
  Wallet, ExternalLink, Bitcoin, Zap, CheckCircle2, XCircle,
  Info, Loader2,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import { useWallet } from '@/context/WalletContext'
import { useNetwork } from '@/context/NetworkContext'
import { APP_NETWORKS, WALLET_TYPES, type WalletType } from '@/utils/constants'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Attribute { id: string; trait_type: string; value: string }

interface Collection { id: string; name: string; network: string; contractAddress?: string }

interface MintForm {
  file:         File | null
  filePreview:  string | null
  nftName:      string
  description:  string
  collectionId: string
  collection:   string
  royaltyBps:   number
  attributes:   Attribute[]
  listForSale:  boolean
  price:        string
}

interface MintResult {
  mintType:      'inscription' | 'opnet'
  txHash:        string
  nftId:         string
  nftName:       string
  network:       string
  inscriptionId?: string
  tokenId?:      string
  metadataUri?:  string
  imageUrl?:     string
  listed:        boolean
}

type Step = 1 | 2 | 3
type MintStatus = 'idle' | 'uploading' | 'signing' | 'minting' | 'done' | 'error'

const INITIAL: MintForm = {
  file: null, filePreview: null,
  nftName: '', description: '',
  collectionId: '', collection: '',
  royaltyBps: 500,
  attributes: [],
  listForSale: false, price: '',
}

const STEPS = [
  { id: 1 as Step, label: 'Media & Details' },
  { id: 2 as Step, label: 'Collection & Pricing' },
  { id: 3 as Step, label: 'Review & Mint' },
]

// ── Page component ────────────────────────────────────────────────────────────

export default function CreateNFTPage() {
  const router = useRouter()
  const wallet = useWallet()
  const { appNetwork, switching: networkSwitching } = useNetwork()

  const netCfg   = APP_NETWORKS[appNetwork]
  const isOpnet  = appNetwork === 'opnet_testnet'
  const isBitcoin = appNetwork === 'bitcoin_mainnet'
  const isComingSoon = netCfg.comingSoon

  const [step,        setStep]        = useState<Step>(1)
  const [form,        setForm]        = useState<MintForm>(INITIAL)
  const [status,      setStatus]      = useState<MintStatus>('idle')
  const [statusMsg,   setStatusMsg]   = useState('')
  const [error,       setError]       = useState<string | null>(null)
  const [result,      setResult]      = useState<MintResult | null>(null)
  const [collections, setCollections] = useState<Collection[]>([])
  const [newColl,     setNewColl]     = useState(false)
  const [newCollName, setNewCollName] = useState('')

  const fileRef = useRef<HTMLInputElement>(null)

  const update = (p: Partial<MintForm>) => setForm((f) => ({ ...f, ...p }))

  // ── Load collections for the active network ───────────────────────────────
  const loadCollections = useCallback(async () => {
    if (!netCfg.walletNetwork) return
    try {
      const res = await fetch(`/api/collections?network=${netCfg.walletNetwork}&limit=100`)
      if (!res.ok) return
      const data = await res.json() as { collections: Collection[] }
      setCollections(data.collections ?? [])
    } catch { /* ignore */ }
  }, [netCfg.walletNetwork])

  useEffect(() => { loadCollections() }, [loadCollections])

  // Reset form when network changes
  useEffect(() => {
    setForm(INITIAL)
    setStep(1)
    setResult(null)
    setError(null)
    setStatus('idle')
    setNewColl(false)
    setNewCollName('')
  }, [appNetwork])

  // ── Image handling ────────────────────────────────────────────────────────
  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) { setError('Only image files supported.'); return }
    if (file.size > 20 * 1024 * 1024)   { setError('Max file size is 20 MB.'); return }
    setError(null)
    update({ file })
    const reader = new FileReader()
    reader.onload = (e) => update({ filePreview: e.target?.result as string })
    reader.readAsDataURL(file)
  }

  // ── Attributes ────────────────────────────────────────────────────────────
  const addAttr   = () => update({ attributes: [...form.attributes, { id: crypto.randomUUID(), trait_type: '', value: '' }] })
  const upAttr    = (id: string, k: 'trait_type' | 'value', v: string) =>
    update({ attributes: form.attributes.map((a) => a.id === id ? { ...a, [k]: v } : a) })
  const rmAttr    = (id: string) => update({ attributes: form.attributes.filter((a) => a.id !== id) })

  // ── Validation ────────────────────────────────────────────────────────────
  const canStep1 = Boolean(form.file && form.nftName.trim())
  const canStep2 = Boolean((form.collectionId || newCollName.trim()) &&
    (!form.listForSale || (form.price && parseFloat(form.price) > 0)))
  const canMint  = wallet.connected && !isComingSoon && !networkSwitching

  // ── Mint ──────────────────────────────────────────────────────────────────
  const handleMint = async () => {
    if (!wallet.connected || !wallet.address) { setError('Connect your wallet first.'); return }
    if (!form.file)                            { setError('Upload an image first.'); return }

    setStatus('idle')
    setError(null)

    try {
      // 1. Upload image
      setStatus('uploading'); setStatusMsg('Uploading image…')
      const fd = new FormData()
      fd.append('file', form.file)
      const upRes = await fetch('/api/uploads', { method: 'POST', body: fd })
      if (!upRes.ok) throw new Error((await upRes.json() as { error: string }).error ?? 'Upload failed')
      const { url: imageUrl } = await upRes.json() as { url: string }

      // Resolve collection info
      const collName = newColl
        ? newCollName.trim()
        : (collections.find((c) => c.id === form.collectionId)?.name ?? form.collection)
      const collId = newColl
        ? collName.toLowerCase().replace(/\s+/g, '-')
        : form.collectionId

      // 2. Sign authorization message
      setStatus('signing'); setStatusMsg('Waiting for wallet signature…')
      const mintMsg = isOpnet
        ? `Mint OPNet NFT "${form.nftName}" in collection "${collName}" on testnet — ${wallet.address}`
        : `Inscribe Bitcoin NFT "${form.nftName}" in collection "${collName}" on mainnet — ${wallet.address}`

      let signature = ''
      try {
        signature = await wallet.signMessage(mintMsg)
      } catch (e) {
        throw new Error(`Wallet rejected signing: ${e instanceof Error ? e.message : 'user cancelled'}`)
      }

      // 3. Call the correct mint API
      setStatus('minting')
      setStatusMsg(isOpnet ? 'Broadcasting to OPNet testnet…' : 'Broadcasting inscription to Bitcoin mainnet…')

      const endpoint = isOpnet ? '/api/mint/opnet' : '/api/mint/bitcoin'
      const mintRes  = await fetch(endpoint, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nftName:        form.nftName,
          description:    form.description || undefined,
          imageUrl,
          collection:     collName,
          collectionId:   collId,
          ownerAddress:   wallet.address,
          royaltyBps:     form.royaltyBps,
          attributes:     form.attributes.filter((a) => a.trait_type && a.value),
          listForSale:    form.listForSale,
          price:          form.listForSale ? parseFloat(form.price) : undefined,
          signature,
          network:        netCfg.walletNetwork,
        }),
      })
      if (!mintRes.ok) {
        const body = await mintRes.json() as { error: string }
        throw new Error(body.error ?? 'Mint API failed')
      }
      const data = await mintRes.json() as {
        txHash: string; nftId: string; nftName: string; network: string
        inscriptionId?: string; tokenId?: string; metadataUri?: string; listing?: unknown
      }

      setStatus('done')
      setResult({
        mintType:      isOpnet ? 'opnet' : 'inscription',
        txHash:        data.txHash,
        nftId:         data.nftId,
        nftName:       data.nftName,
        network:       data.network,
        inscriptionId: data.inscriptionId,
        tokenId:       data.tokenId,
        metadataUri:   data.metadataUri,
        imageUrl,
        listed:        Boolean(data.listing),
      })
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : 'Minting failed')
    }
  }

  // ── Success screen ────────────────────────────────────────────────────────
  if (status === 'done' && result) {
    return (
      <div className="max-w-lg mx-auto py-10 text-center">
        {/* Success icon */}
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-green-600/20 to-emerald-600/10 border border-green-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-green-400" />
          </div>
        </div>

        <h2 className="text-3xl font-black text-white mb-1">NFT Minted!</h2>
        <p className="text-gray-400 text-sm mb-6">
          Your NFT is live on{' '}
          <span className="font-semibold" style={{ color: netCfg.dotColor }}>{netCfg.name}</span>
        </p>

        {/* NFT preview card */}
        <div className="rounded-2xl border border-white/10 bg-[#13132d] overflow-hidden mb-6 text-left">
          {result.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={result.imageUrl} alt={result.nftName} className="w-full h-56 object-cover" />
          )}
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">{result.nftName}</h3>
              <span
                className="text-xs px-2.5 py-1 rounded-full border font-semibold"
                style={{ color: netCfg.dotColor, borderColor: `${netCfg.dotColor}40`, backgroundColor: `${netCfg.dotColor}15` }}
              >
                {result.mintType === 'opnet' ? 'OP721' : 'Ordinals'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 text-sm">
              <Row label="Network"  value={netCfg.name} />
              <Row label="Tx Hash"  value={`${result.txHash.slice(0, 16)}…${result.txHash.slice(-8)}`} mono />
              {result.inscriptionId && (
                <Row label="Inscription ID" value={`${result.inscriptionId.slice(0, 20)}…`} mono />
              )}
              {result.tokenId && (
                <Row label="Token ID"  value={`#${result.tokenId}`} />
              )}
              {result.metadataUri && (
                <Row label="Metadata" value={result.metadataUri.slice(0, 30) + '…'} mono />
              )}
              {result.listed && (
                <div className="flex items-center gap-2 text-green-400">
                  <Check className="w-3.5 h-3.5" />
                  <span className="text-xs">Listed on marketplace</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button variant="primary" size="lg" glow icon={<ExternalLink className="w-4 h-4" />}
            onClick={() => router.push('/marketplace')}>
            View in Marketplace
          </Button>
          <Button variant="secondary" size="lg" onClick={() => router.push('/my-nfts')}>
            My NFTs
          </Button>
          <Button variant="ghost" size="lg"
            onClick={() => { setForm(INITIAL); setStep(1); setResult(null); setError(null); setStatus('idle') }}>
            Mint Another
          </Button>
        </div>
      </div>
    )
  }

  // ── Main form ─────────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3 mb-1">
            <PlusCircle className="w-7 h-7 text-violet-400" />
            Create NFT
          </h1>
          <p className="text-gray-400 text-sm">Mint your NFT on Bitcoin Layer 1 via OPNet</p>
        </div>

        {/* Network badge */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium shrink-0"
          style={{
            backgroundColor: `${netCfg.dotColor}12`,
            borderColor:     `${netCfg.dotColor}40`,
            color:           netCfg.dotColor,
          }}
        >
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: netCfg.dotColor }} />
          {networkSwitching ? 'Switching…' : netCfg.shortName}
        </div>
      </div>

      {/* Coming Soon banner */}
      {isComingSoon && (
        <div className="mb-6 p-4 rounded-2xl bg-violet-600/10 border border-violet-500/25 flex items-start gap-3">
          <Info className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-violet-300 mb-0.5">Network not yet available</p>
            <p className="text-xs text-violet-400/70">{netCfg.tooltip}</p>
          </div>
        </div>
      )}

      {/* Network info banner */}
      {isOpnet && (
        <div className="mb-5 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15 flex items-start gap-2">
          <Zap className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="text-xs text-blue-400/80">
            <strong>OPNet Testnet mode</strong> — NFTs will be minted as OP721 tokens on OPNet Signet.
            OPWallet signature required.
          </p>
        </div>
      )}
      {isBitcoin && (
        <div className="mb-5 p-3 rounded-xl bg-amber-500/5 border border-amber-500/15 flex items-start gap-2">
          <Bitcoin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-400/80">
            <strong>Bitcoin Mainnet mode</strong> — NFTs will be inscribed as Bitcoin Ordinals.
            Real BTC required for inscription fees.
          </p>
        </div>
      )}

      {/* Step indicators */}
      <div className="flex items-center gap-1 mb-6">
        {STEPS.map(({ id, label }, idx) => (
          <React.Fragment key={id}>
            <button
              onClick={() => step > id && setStep(id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm transition-all duration-200 ${
                step === id
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white font-semibold'
                  : step > id
                  ? 'text-green-400 cursor-pointer hover:bg-green-500/10'
                  : 'text-gray-600 cursor-default'
              }`}
            >
              {step > id
                ? <Check className="w-3.5 h-3.5" />
                : <span className="w-4 h-4 text-xs font-bold flex items-center justify-center rounded-full border border-current">{id}</span>
              }
              <span className="hidden sm:block">{label}</span>
            </button>
            {idx < STEPS.length - 1 && (
              <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${step > id ? 'text-green-400' : 'text-gray-700'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* ── STEP 1: Media & Details ── */}
      {step === 1 && (
        <div className="rounded-2xl border border-white/8 bg-[#13132d] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-white mb-0.5">Media & Details</h2>
            <p className="text-gray-500 text-sm">Upload your NFT image and fill in the basic info.</p>
          </div>

          {/* Image upload */}
          {form.filePreview ? (
            <div className="relative rounded-2xl overflow-hidden border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.filePreview} alt="Preview" className="w-full h-64 object-contain bg-black/40" />
              <button
                onClick={() => update({ file: null, filePreview: null })}
                className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/70 border border-white/10 flex items-center justify-center text-gray-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-black/70 backdrop-blur-sm border border-white/10">
                <ImageIcon className="w-4 h-4 text-violet-400" />
                <span className="text-xs text-white truncate max-w-[200px]">{form.file?.name}</span>
                <span className="text-xs text-gray-500">{((form.file?.size ?? 0) / 1024).toFixed(0)} KB</span>
              </div>
            </div>
          ) : (
            <div
              className="border-2 border-dashed border-white/15 hover:border-violet-500/50 rounded-2xl p-10 text-center cursor-pointer transition-all hover:bg-violet-500/3"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f) }}
              onClick={() => fileRef.current?.click()}
            >
              <div className="w-14 h-14 rounded-2xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-7 h-7 text-violet-400" />
              </div>
              <p className="text-white font-semibold mb-1">Drop image here or click to upload</p>
              <p className="text-gray-500 text-sm">PNG, JPG, GIF, WEBP — Max 20 MB</p>
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
            </div>
          )}

          {/* NFT Name */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">NFT Name *</label>
            <input
              value={form.nftName}
              onChange={(e) => update({ nftName: e.target.value })}
              placeholder="e.g. Bitcoin Punk #1337"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-violet-500/50 transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              placeholder="Describe your NFT…"
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-violet-500/50 resize-none transition-colors"
            />
          </div>

          {/* Attributes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-300">Attributes / Traits</label>
              <button onClick={addAttr}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-violet-500/30 text-gray-400 hover:text-violet-400 text-xs font-medium transition-colors">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            {form.attributes.length === 0 ? (
              <div className="p-3 rounded-xl bg-white/3 border border-dashed border-white/10 text-center">
                <p className="text-xs text-gray-600">Optional — add traits to make your NFT more discoverable</p>
              </div>
            ) : (
              <div className="space-y-2">
                {form.attributes.map((a) => (
                  <div key={a.id} className="flex gap-2">
                    <input value={a.trait_type} onChange={(e) => upAttr(a.id, 'trait_type', e.target.value)}
                      placeholder="Type (e.g. Background)"
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-violet-500/50" />
                    <input value={a.value} onChange={(e) => upAttr(a.id, 'value', e.target.value)}
                      placeholder="Value (e.g. Blue)"
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-violet-500/50" />
                    <button onClick={() => rmAttr(a.id)}
                      className="w-9 h-9 rounded-xl bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/20 flex items-center justify-center text-gray-500 hover:text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <ErrorBox msg={error} />}

          <NavBar
            onBack={null}
            onNext={() => { setError(null); setStep(2) }}
            nextDisabled={!canStep1}
            nextLabel="Continue"
          />
        </div>
      )}

      {/* ── STEP 2: Collection & Pricing ── */}
      {step === 2 && (
        <div className="rounded-2xl border border-white/8 bg-[#13132d] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-white mb-0.5">Collection & Pricing</h2>
            <p className="text-gray-500 text-sm">Choose which collection this NFT belongs to and set royalties.</p>
          </div>

          {/* Collection selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300">Collection *</label>
              <button
                onClick={() => setNewColl(!newColl)}
                className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
              >
                {newColl ? 'Select existing' : '+ New collection'}
              </button>
            </div>

            {newColl ? (
              <input
                value={newCollName}
                onChange={(e) => setNewCollName(e.target.value)}
                placeholder="New collection name…"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-violet-500/50 transition-colors"
              />
            ) : (
              <select
                value={form.collectionId}
                onChange={(e) => {
                  const col = collections.find((c) => c.id === e.target.value)
                  update({ collectionId: e.target.value, collection: col?.name ?? '' })
                }}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-violet-500/50 transition-colors appearance-none"
              >
                <option value="" className="bg-[#0d0d2b] text-gray-500">— Select a collection —</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0d0d2b]">{c.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Royalty */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-gray-300">Creator Royalty</label>
              <span className="text-sm font-bold text-violet-400">{(form.royaltyBps / 100).toFixed(1)}%</span>
            </div>
            <input
              type="range" min={0} max={1000} step={50}
              value={form.royaltyBps}
              onChange={(e) => update({ royaltyBps: parseInt(e.target.value) })}
              className="w-full accent-violet-600"
            />
            <div className="flex justify-between text-[11px] text-gray-600 mt-1">
              <span>0%</span><span>5%</span><span>10%</span>
            </div>
          </div>

          {/* List for sale */}
          <div className="p-4 rounded-2xl bg-white/3 border border-white/8 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">List for Sale Immediately</p>
                <p className="text-xs text-gray-500 mt-0.5">NFT will appear on the marketplace after minting</p>
              </div>
              <button
                onClick={() => update({ listForSale: !form.listForSale })}
                className={`relative w-11 h-6 rounded-full transition-colors ${form.listForSale ? 'bg-violet-600' : 'bg-white/15'}`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.listForSale ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            {form.listForSale && (
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Sale Price (BTC) *</label>
                <div className="relative">
                  <input
                    type="number" value={form.price} min={0} step={0.001}
                    onChange={(e) => update({ price: e.target.value })}
                    placeholder="0.05"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-violet-500/50 pr-14"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">BTC</span>
                </div>
                {form.price && parseFloat(form.price) > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    ≈ {(parseFloat(form.price) * 1e8).toLocaleString()} sats
                    · You receive {(parseFloat(form.price) * 0.975).toFixed(6)} BTC after 2.5% fee
                  </p>
                )}
              </div>
            )}
          </div>

          {error && <ErrorBox msg={error} />}

          <NavBar onBack={() => setStep(1)} onNext={() => { setError(null); setStep(3) }} nextDisabled={!canStep2} nextLabel="Review" />
        </div>
      )}

      {/* ── STEP 3: Review & Mint ── */}
      {step === 3 && (
        <div className="rounded-2xl border border-white/8 bg-[#13132d] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-white mb-0.5">Review & Mint</h2>
            <p className="text-gray-500 text-sm">
              {isOpnet ? 'Mint via OPNet OP721 contract.' : 'Inscribe via Bitcoin Ordinals protocol.'}
            </p>
          </div>

          {/* Preview */}
          <div className="flex gap-4 p-4 rounded-2xl bg-white/3 border border-white/8">
            {form.filePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.filePreview} alt="NFT" className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/10" />
            ) : (
              <div className="w-20 h-20 rounded-xl nft-gradient-1 shrink-0 border border-white/10" />
            )}
            <div className="space-y-1.5 flex-1 min-w-0">
              <Row label="Name"       value={form.nftName || '—'} />
              <Row label="Collection" value={(newColl ? newCollName : (collections.find((c) => c.id === form.collectionId)?.name)) || '—'} />
              <Row label="Network"    value={netCfg.name} color={netCfg.dotColor} />
              <Row label="Protocol"   value={isOpnet ? 'OP721 (OPNet)' : 'Ordinals (Bitcoin)'} />
              <Row label="Royalty"    value={`${(form.royaltyBps / 100).toFixed(1)}%`} />
              <Row label="Listing"    value={form.listForSale ? `${form.price} BTC` : 'Not listed'} />
            </div>
          </div>

          {/* Wallet section */}
          {!wallet.connected ? (
            <div className="p-4 rounded-2xl border border-white/10 bg-white/3">
              <p className="text-sm font-semibold text-white mb-3">Connect wallet to mint</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(WALLET_TYPES) as WalletType[]).map((t) => (
                  <button key={t} onClick={() => wallet.connect(t)} disabled={wallet.connecting}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all disabled:opacity-40">
                    <span className="text-lg">{WALLET_TYPES[t].icon}</span>
                    <span className="text-sm text-gray-300">{WALLET_TYPES[t].name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-green-500/5 border border-green-500/20">
              <Wallet className="w-4 h-4 text-green-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-green-400">Wallet Connected</p>
                <p className="text-xs text-gray-500 truncate">{wallet.address}</p>
              </div>
            </div>
          )}

          {/* Mint status */}
          {status !== 'idle' && status !== 'done' && status !== 'error' && (
            <MintStatusBar status={status} message={statusMsg} />
          )}

          {error && <ErrorBox msg={error} />}

          {/* Fee info */}
          <div className="text-xs text-gray-600 p-3 rounded-xl bg-white/2 border border-white/5 space-y-1">
            {isOpnet ? (
              <>
                <p>• OPNet gas fee: ~1,000 sats</p>
                <p>• Signature: OPWallet required</p>
                <p>• Token stored on OPNet testnet (Signet)</p>
              </>
            ) : (
              <>
                <p>• Bitcoin inscription fee: ~5,000–20,000 sats depending on size</p>
                <p>• Inscription stored permanently on Bitcoin mainnet</p>
                <p>• Supports Unisat, Xverse, OKX wallets</p>
              </>
            )}
          </div>

          <NavBar
            onBack={() => setStep(2)}
            onNext={handleMint}
            nextDisabled={!canMint || status === 'uploading' || status === 'signing' || status === 'minting'}
            nextLabel={
              status === 'uploading' ? 'Uploading…' :
              status === 'signing'   ? 'Signing…'   :
              status === 'minting'   ? 'Minting…'   :
              isOpnet ? 'Mint on OPNet' : 'Inscribe on Bitcoin'
            }
            nextIcon={
              (status === 'uploading' || status === 'signing' || status === 'minting')
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : isOpnet
                ? <Zap className="w-4 h-4" />
                : <Rocket className="w-4 h-4" />
            }
            nextLoading={status === 'uploading' || status === 'signing' || status === 'minting'}
          />
        </div>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Row({ label, value, mono, color }: { label: string; value: string; mono?: boolean; color?: string }) {
  return (
    <div className="flex items-center justify-between text-sm gap-2">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className={`truncate font-medium ${mono ? 'font-mono text-xs' : ''}`}
        style={{ color: color ?? '#fff' }}>
        {value}
      </span>
    </div>
  )
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
      <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
      <p className="text-xs text-red-400 leading-relaxed">{msg}</p>
    </div>
  )
}

function MintStatusBar({ status, message }: { status: MintStatus; message: string }) {
  const colors: Record<string, string> = {
    uploading: 'text-blue-400 border-blue-500/20 bg-blue-500/5',
    signing:   'text-amber-400 border-amber-500/20 bg-amber-500/5',
    minting:   'text-violet-400 border-violet-500/20 bg-violet-500/5',
  }
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border ${colors[status] ?? 'text-gray-400 border-white/10 bg-white/3'}`}>
      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  )
}

function NavBar({
  onBack, onNext, nextDisabled, nextLabel, nextIcon, nextLoading,
}: {
  onBack: (() => void) | null
  onNext: () => void
  nextDisabled: boolean
  nextLabel: string
  nextIcon?: React.ReactNode
  nextLoading?: boolean
}) {
  return (
    <div className="flex items-center justify-between pt-4 border-t border-white/8">
      {onBack ? (
        <Button variant="ghost" size="md" onClick={onBack} icon={<ChevronLeft className="w-4 h-4" />}>
          Back
        </Button>
      ) : <div />}
      <Button
        variant="primary" size="md" glow
        disabled={nextDisabled}
        loading={nextLoading}
        onClick={onNext}
        icon={nextIcon}
        iconPosition="right"
      >
        {nextLabel}
      </Button>
    </div>
  )
}
