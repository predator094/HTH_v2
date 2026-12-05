'use client'

import { useState } from 'react'
import { createDonationOrder, verifyDonation, type RazorpayHandlerResponse } from '../lib/api'
import { Button, ErrorText } from './ui'

const TIERS = [50, 100, 250]
const RZP_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
  }
}

type Status = 'idle' | 'loading' | 'thanks' | 'error'

// Load Razorpay only when someone actually wants to tip — keeps it off every page load.
let rzpPromise: Promise<void> | null = null
function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  if (!rzpPromise) {
    rzpPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = RZP_SRC
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => { rzpPromise = null; reject(new Error('razorpay load failed')) }
      document.body.appendChild(s)
    })
  }
  return rzpPromise
}

export default function CoffeeWidget() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  const donate = async (amount: number) => {
    setError(null)
    setStatus('loading')
    try {
      await loadRazorpay()
    } catch {
      setStatus('error')
      setError('Couldn’t load the payment window. Check your connection (or ad-blocker) and try again.')
      return
    }
    try {
      const order = await createDonationOrder(amount)
      const rzp = new window.Razorpay!({
        key: order.key,
        amount: order.amount,
        currency: 'INR',
        order_id: order.order_id,
        name: 'Myobu',
        description: `₹${amount} tip · thank you 🦊`,
        theme: { color: '#6c7d4d' },
        handler: async (response: RazorpayHandlerResponse) => {
          try {
            await verifyDonation(response)
            setStatus('thanks')
          } catch {
            setStatus('error')
            setError('Payment went through but we couldn’t confirm it yet. No need to pay again — it’ll reconcile shortly.')
          }
        },
        modal: { ondismiss: () => setStatus('idle') },
      })
      rzp.open()
    } catch {
      setStatus('error')
      setError('Couldn’t start the payment. Please try again in a moment.')
    }
  }

  if (status === 'thanks') {
    return (
      <p role="status" className="m-0 font-display text-[15px] font-semibold text-ink">
        Thank you for the coffee <span aria-hidden="true">🦊☕</span>
      </p>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div role="group" aria-label="Tip amount" className="flex flex-wrap justify-center gap-2.5">
        {TIERS.map(amt => (
          <Button
            key={amt}
            variant="moss"
            onClick={() => donate(amt)}
            busy={status === 'loading'}
            className="!rounded-[13px] !px-[22px] !py-2.5 !text-[14.5px]"
            aria-label={`Tip ₹${amt}`}
          >
            ₹{amt}
          </Button>
        ))}
      </div>
      {error && <ErrorText className="justify-center text-center">{error}</ErrorText>}
    </div>
  )
}
