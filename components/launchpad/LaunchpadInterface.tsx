'use client'

import React, { useState } from 'react'
import {
  Code2, Rocket, Plus, Trash2, CheckCircle, AlertCircle, ChevronDown, ChevronUp, Zap, Wallet
} from 'lucide-react'
import Button from '@/components/ui/Button'
import { useWallet } from '@/context/WalletContext'

interface TraitType {
  name: string
  values: string
}

interface MintPhase {
  name: string
  price: string
  maxPerWallet: string
  startDate: string
  allowlistOnly: boolean
}

interface LaunchpadForm {
  collectionName: string
  symbol: string
  description: string
  maxSupply: string
  royaltyBps: string
  network: 'mainnet' | 'testnet'
  traits: TraitType[]
  phases: MintPhase[]
}

const defaultForm: LaunchpadForm = {
  collectionName: '',
  symbol: '',
  description: '',
  maxSupply: '1000',
  royaltyBps: '500',
  network: 'testnet',
  traits: [{ name: 'Background', values: 'Red, Blue, Green, Purple' }],
  phases: [{ name: 'Public', price: '0.01', maxPerWallet: '3', startDate: '', allowlistOnly: false }],
}

type Step = 'details' | 'traits' | 'phases' | 'deploy'

const STEPS: { id: Step; label: string }[] = [
  { id: 'details', label: 'Collection Details' },
  { id: 'traits', label: 'Trait Types' },
  { id: 'phases', label: 'Mint Phases' },
  { id: 'deploy', label: 'Deploy Contract' },
]

export default function LaunchpadInterface() {
  const { connected, address, signMessage } = useWallet()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>('details')
  const [form, setForm] = useState<LaunchpadForm>(defaultForm)
  const [deploying, setDeploying] = useState(false)
  const [deployed, setDeployed] = useState(false)
  const [contractAddr, setContractAddr] = useState('')
  const [error, setError] = useState('')

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  const updateForm = (key: keyof LaunchpadForm, value: unknown) =>
    setForm((f) => ({ ...f, [key]: value }))

  const addTrait = () =>
    updateForm('traits', [...form.traits, { name: '', values: '' }])

  const removeTrait = (i: number) =>
    updateForm('traits', form.traits.filter((_, idx) => idx !== i))

  const updateTrait = (i: number, key: keyof TraitType, val: string) =>
    updateForm('traits', form.traits.map((t, idx) => (idx === i ? { ...t, [key]: val } : t)))

  const addPhase = () =>
    updateForm('phases', [
      ...form.phases,
      { name: '', price: '0.01', maxPerWallet: '5', startDate: '', allowlistOnly: false },
    ])

  const removePhase = (i: number) =>
    updateForm('phases', form.phases.filter((_, idx) => idx !== i))

  const updatePhase = (i: number, key: keyof MintPhase, val: string | boolean) =>
    updateForm('phases', form.phases.map((p, idx) => (idx === i ? { ...p, [key]: val } : p)))

  const handleDeploy = async () => {
    setError('')
    if (!connected || !address) { setError('Please connect your wallet first'); return }
    if (!form.collectionName) { setError('Collection name is required'); return }
    if (!form.symbol) { setError('Symbol is required'); return }
    if (!form.maxSupply || Number(form.maxSupply) < 1) { setError('Invalid max supply'); return }

    setDeploying(true)
    try {
      // Sign a deploy authorisation message
      if (signMessage) {
        const message =
          `OPNet Marketplace — Deploy Collection\n` +
          `Name: ${form.collectionName}\n` +
          `Symbol: ${form.symbol}\n` +
          `Supply: ${form.maxSupply}\n` +
          `Network: ${form.network}\n` +
          `Creator: ${address}\n` +
          `Timestamp: ${Date.now()}`
        try {
          await signMessage(message)
        } catch {
          setError('Deploy cancelled: wallet signing was rejected')
          setDeploying(false)
          return
        }
      }

      const now = Date.now()
      const res = await fetch('/api/launchpad/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.collectionName,
          symbol: form.symbol,
          description: form.description,
          maxSupply: Number(form.maxSupply),
          royaltyBps: Number(form.royaltyBps),
          network: form.network,
          creatorAddress: address,
          phases: form.phases.map((p) => ({
            name: p.name || 'Public',
            type: p.allowlistOnly ? 'allowlist' : 'public',
            price: Number(p.price) || 0.01,
            maxPerWallet: Number(p.maxPerWallet) || 5,
            startTime: p.startDate ? new Date(p.startDate).getTime() : now,
            endTime: p.startDate ? new Date(p.startDate).getTime() + 86400000 * 7 : now + 86400000 * 7,
          })),
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        setError(err.error ?? 'Deployment failed')
        setDeploying(false)
        return
      }

      const data = await res.json()
      setContractAddr(data.collection?.contractAddress ?? '')
      setDeployed(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Deployment failed')
    } finally {
      setDeploying(false)
    }
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-[#13132d] overflow-hidden">
      {/* Toggle header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-6 py-5 hover:bg-white/2 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600/20 to-blue-600/20 flex items-center justify-center border border-violet-500/20">
            <Code2 className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-white">Launch New Collection</p>
            <p className="text-xs text-gray-500">Deploy an OPNet NFT smart contract or Ordinals collection</p>
          </div>
        </div>
        {open ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
      </button>

      {open && (
        <div className="border-t border-white/8">
          {deployed ? (
            /* ── Deployed state ── */
            <div className="p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Contract Deployed!</h3>
              <p className="text-gray-400 text-sm mb-4">{form.collectionName} is live on {form.network}.</p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 mb-6">
                <span className="text-xs text-gray-400 font-mono break-all">{contractAddr}</span>
              </div>
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => { setDeployed(false); setForm(defaultForm); setStep('details') }}
                >
                  Deploy Another
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6">
              {/* Step indicator */}
              <div className="flex items-center gap-1 mb-6">
                {STEPS.map(({ id, label }, i) => (
                  <React.Fragment key={id}>
                    <button
                      onClick={() => setStep(id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        step === id
                          ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30'
                          : i < stepIndex
                          ? 'text-green-400 bg-green-500/10'
                          : 'text-gray-500 hover:text-gray-300'
                      }`}
                    >
                      {i < stepIndex && <CheckCircle className="w-3 h-3" />}
                      {label}
                    </button>
                    {i < STEPS.length - 1 && <div className="flex-1 h-px bg-white/8" />}
                  </React.Fragment>
                ))}
              </div>

              {/* ── Step: Details ── */}
              {step === 'details' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Collection Name *</label>
                      <input
                        className="input-field w-full"
                        placeholder="My OPNet Collection"
                        value={form.collectionName}
                        onChange={(e) => updateForm('collectionName', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Symbol *</label>
                      <input
                        className="input-field w-full"
                        placeholder="MNFT"
                        value={form.symbol}
                        onChange={(e) => updateForm('symbol', e.target.value.toUpperCase())}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Description</label>
                    <textarea
                      className="input-field w-full h-20 resize-none"
                      placeholder="Describe your collection…"
                      value={form.description}
                      onChange={(e) => updateForm('description', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Max Supply *</label>
                      <input
                        type="number"
                        className="input-field w-full"
                        placeholder="1000"
                        value={form.maxSupply}
                        onChange={(e) => updateForm('maxSupply', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Royalty (bps)</label>
                      <input
                        type="number"
                        className="input-field w-full"
                        placeholder="500 = 5%"
                        value={form.royaltyBps}
                        onChange={(e) => updateForm('royaltyBps', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Network</label>
                      <select
                        className="input-field w-full"
                        value={form.network}
                        onChange={(e) => updateForm('network', e.target.value)}
                      >
                        <option value="testnet">OPNet Testnet</option>
                        <option value="mainnet">Bitcoin Mainnet</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step: Traits ── */}
              {step === 'traits' && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-500">Define the trait categories for your NFTs.</p>
                  {form.traits.map((trait, i) => (
                    <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-3 items-start">
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">Trait Name</label>
                        <input
                          className="input-field w-full"
                          placeholder="Background"
                          value={trait.name}
                          onChange={(e) => updateTrait(i, 'name', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">Values (comma-separated)</label>
                        <input
                          className="input-field w-full"
                          placeholder="Red, Blue, Green"
                          value={trait.values}
                          onChange={(e) => updateTrait(i, 'values', e.target.value)}
                        />
                      </div>
                      <div className="pt-5">
                        <button onClick={() => removeTrait(i)} className="text-gray-600 hover:text-red-400 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addTrait}>
                    Add Trait
                  </Button>
                </div>
              )}

              {/* ── Step: Phases ── */}
              {step === 'phases' && (
                <div className="space-y-4">
                  <p className="text-xs text-gray-500">Configure mint phases (allowlist, public, etc.)</p>
                  {form.phases.map((phase, i) => (
                    <div key={i} className="p-4 rounded-xl bg-white/3 border border-white/8 space-y-3">
                      <div className="flex items-center justify-between">
                        <input
                          className="input-field flex-1 mr-3"
                          placeholder="Phase name (e.g. Public)"
                          value={phase.name}
                          onChange={(e) => updatePhase(i, 'name', e.target.value)}
                        />
                        <button onClick={() => removePhase(i)} className="text-gray-600 hover:text-red-400 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Mint Price (BTC)</label>
                          <input
                            type="number"
                            className="input-field w-full"
                            step="0.001"
                            placeholder="0.01"
                            value={phase.price}
                            onChange={(e) => updatePhase(i, 'price', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Max / Wallet</label>
                          <input
                            type="number"
                            className="input-field w-full"
                            placeholder="3"
                            value={phase.maxPerWallet}
                            onChange={(e) => updatePhase(i, 'maxPerWallet', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Start Date</label>
                          <input
                            type="datetime-local"
                            className="input-field w-full"
                            value={phase.startDate}
                            onChange={(e) => updatePhase(i, 'startDate', e.target.value)}
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={phase.allowlistOnly}
                          onChange={(e) => updatePhase(i, 'allowlistOnly', e.target.checked)}
                          className="rounded"
                        />
                        <span className="text-xs text-gray-400">Allowlist only</span>
                      </label>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addPhase}>
                    Add Phase
                  </Button>
                </div>
              )}

              {/* ── Step: Deploy ── */}
              {step === 'deploy' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/3 border border-white/8 space-y-2">
                    <h4 className="text-sm font-semibold text-white mb-3">Deployment Summary</h4>
                    {[
                      ['Collection', form.collectionName || '—'],
                      ['Symbol', form.symbol || '—'],
                      ['Max Supply', form.maxSupply],
                      ['Royalty', `${(Number(form.royaltyBps) / 100).toFixed(1)}%`],
                      ['Network', form.network === 'testnet' ? 'OPNet Testnet' : 'Bitcoin Mainnet'],
                      ['Trait Types', String(form.traits.length)],
                      ['Mint Phases', String(form.phases.length)],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between text-sm">
                        <span className="text-gray-400">{label}</span>
                        <span className="text-white font-medium">{value}</span>
                      </div>
                    ))}
                  </div>

                  {!connected && (
                    <div className="flex gap-2 p-3 rounded-xl bg-violet-500/5 border border-violet-500/15">
                      <Wallet className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-violet-300">
                        Connect your wallet to deploy. Your address will be set as the collection creator.
                      </p>
                    </div>
                  )}
                  {form.network === 'mainnet' && (
                    <div className="flex gap-2 p-3 rounded-xl bg-amber-500/5 border border-amber-500/15">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-300">
                        Mainnet deployment uses real BTC. Ensure your wallet is funded.
                      </p>
                    </div>
                  )}

                  {error && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {error}
                    </div>
                  )}
                </div>
              )}

              {/* Navigation */}
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/8">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => stepIndex > 0 && setStep(STEPS[stepIndex - 1].id)}
                  disabled={stepIndex === 0}
                >
                  Back
                </Button>

                {step !== 'deploy' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setStep(STEPS[stepIndex + 1].id)}
                  >
                    Next →
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={deploying ? <Zap className="w-4 h-4 animate-pulse" /> : <Rocket className="w-4 h-4" />}
                    loading={deploying}
                    onClick={handleDeploy}
                    glow
                  >
                    {deploying ? 'Deploying…' : 'Deploy Contract'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
